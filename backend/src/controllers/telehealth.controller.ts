/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import crypto from 'crypto';
import type { AuthRequest } from '../types';

const createRoomSchema = z.object({
  appointment_id: z.string().uuid(),
});

export async function createRoom(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const body = createRoomSchema.parse(req.body);

    // Verify appointment exists and is a telehealth type
    const { data: appointment, error: aptError } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', body.appointment_id)
      .single();

    if (aptError || !appointment) {
      next({ status: 404, message: 'Appointment not found' });
      return;
    }

    if (appointment.type !== 'telehealth') {
      next({ status: 400, message: 'This appointment is not a telehealth appointment' });
      return;
    }

    // Authorization: only the patient or doctor of this appointment
    if (user.role === 'patient' && appointment.patient_id !== user.id) {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    // Check if a room already exists for this appointment
    const { data: existingSession } = await supabase
      .from('telehealth_sessions')
      .select('*')
      .eq('appointment_id', body.appointment_id)
      .single();

    if (existingSession) {
      res.json({ session: existingSession });
      return;
    }

    // Generate a unique room ID
    const roomId = `pt-clinic-${body.appointment_id.slice(0, 8)}-${crypto.randomBytes(4).toString('hex')}`;

    const { data: session, error: createError } = await supabase
      .from('telehealth_sessions')
      .insert({
        appointment_id: body.appointment_id,
        room_id: roomId,
      })
      .select()
      .single();

    if (createError) {
      next({ status: 500, message: createError.message });
      return;
    }

    // Notify the other party
    const notifyUserId =
      user.id === appointment.patient_id
        ? (await supabase.from('doctors').select('user_id').eq('id', appointment.doctor_id).single()).data?.user_id
        : appointment.patient_id;

    if (notifyUserId) {
      await supabase.from('notifications').insert({
        user_id: notifyUserId,
        title: 'Telehealth Room Ready',
        message: 'Your telehealth session room has been created. You can join now.',
        type: 'appointment',
        link: `/telehealth/${body.appointment_id}`,
      });
    }

    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
}

export async function getSession(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { appointmentId } = req.params;

    // Get the session
    const { data: session, error } = await supabase
      .from('telehealth_sessions')
      .select(`
        *,
        appointments:appointment_id (
          id, patient_id, doctor_id, appointment_date, start_time, end_time,
          doctors:doctor_id (
            profiles:user_id ( full_name, avatar_url )
          ),
          patient_profiles:patient_id ( full_name, avatar_url )
        )
      `)
      .eq('appointment_id', appointmentId)
      .single();

    if (error || !session) {
      next({ status: 404, message: 'Telehealth session not found' });
      return;
    }

    // Authorization
    const apt = session.appointments as any;
    if (user.role === 'patient' && apt?.patient_id !== user.id) {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    res.json({ session });
  } catch (err) {
    next(err);
  }
}

const updateSessionSchema = z.object({
  session_notes: z.string().optional(),
  ended_at: z.string().optional(),
});

export async function updateSession(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { appointmentId } = req.params;
    const body = updateSessionSchema.parse(req.body);

    // Get the session
    const { data: session, error } = await supabase
      .from('telehealth_sessions')
      .select('*, appointments:appointment_id ( patient_id, doctor_id )')
      .eq('appointment_id', appointmentId)
      .single();

    if (error || !session) {
      next({ status: 404, message: 'Telehealth session not found' });
      return;
    }

    // Only the doctor can update session notes
    const apt = session.appointments as any;
    if (user.role === 'patient' && apt?.patient_id !== user.id) {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    const updateData: Record<string, string> = {};
    if (body.session_notes !== undefined) updateData.session_notes = body.session_notes;
    if (body.ended_at !== undefined) updateData.ended_at = body.ended_at;

    const { data: updated, error: updateError } = await supabase
      .from('telehealth_sessions')
      .update(updateData)
      .eq('id', session.id)
      .select()
      .single();

    if (updateError) {
      next({ status: 500, message: updateError.message });
      return;
    }

    res.json({ session: updated });
  } catch (err) {
    next(err);
  }
}
