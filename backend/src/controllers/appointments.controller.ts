/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import { parse, addMinutes, format, addDays } from 'date-fns';
import type { AuthRequest } from '../types';
import { sendEmail } from '../lib/email';
import {
  appointmentConfirmationEmail,
  appointmentCancelledEmail,
  appointmentStatusUpdateEmail,
} from '../lib/email-templates';

const bookAppointmentSchema = z.object({
  doctor_id: z.string().uuid(),
  department_id: z.string().uuid(),
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:MM'),
  type: z.enum(['in_person', 'telehealth']).default('in_person'),
  notes: z.string().optional(),
  family_member_id: z.string().uuid().optional(),
  booked_for_name: z.string().optional(),
  booked_for_relation: z.string().optional(),
});

const updateAppointmentSchema = z.object({
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  start_time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  cancellation_reason: z.string().optional(),
  status: z.enum(['cancelled']).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['confirmed', 'completed', 'cancelled', 'no_show']),
  notes: z.string().optional(),
});

export async function bookAppointment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = bookAppointmentSchema.parse(req.body);
    const patientId = req.user!.id;

    // Get doctor details
    const { data: doctor, error: docError } = await supabase
      .from('doctors')
      .select('id, user_id, consultation_fee, follow_up_fee, department_id')
      .eq('id', body.doctor_id)
      .single();

    if (docError || !doctor) {
      next({ status: 404, message: 'Doctor not found' });
      return;
    }

    // Calculate end_time
    const startRef = parse(body.start_time, 'HH:mm', new Date());
    // Get slot duration from doctor_availability for this day
    const appointmentDate = parse(body.appointment_date, 'yyyy-MM-dd', new Date());
    const dayOfWeek = appointmentDate.getDay();
    const { data: availabilityRec } = await supabase
      .from('doctor_availability')
      .select('slot_duration_minutes')
      .eq('doctor_id', body.doctor_id)
      .eq('day_of_week', dayOfWeek)
      .eq('is_active', true)
      .limit(1)
      .single();
    const slotDuration = availabilityRec?.slot_duration_minutes || 30;
    const endTime = format(addMinutes(startRef, slotDuration), 'HH:mm');

    // Check for double-booking
    const { data: existing } = await supabase
      .from('appointments')
      .select('id')
      .eq('doctor_id', body.doctor_id)
      .eq('appointment_date', body.appointment_date)
      .eq('start_time', body.start_time)
      .in('status', ['pending', 'confirmed'])
      .limit(1);

    if (existing && existing.length > 0) {
      next({ status: 409, message: 'This time slot is already booked' });
      return;
    }

    // Determine fee based on appointment type
    let fee = doctor.consultation_fee;

    // Check if patient has returning visits (for automatic follow-up pricing)
    const { data: prevAppointments } = await supabase
      .from('appointments')
      .select('id')
      .eq('patient_id', patientId)
      .eq('doctor_id', body.doctor_id)
      .eq('status', 'completed')
      .limit(1);

    if (prevAppointments && prevAppointments.length > 0) {
      fee = doctor.follow_up_fee;
    }

    // Check for active bundle
    const { data: activeBundle } = await supabase
      .from('patient_bundles')
      .select('*')
      .eq('patient_id', patientId)
      .gt('sessions_remaining', 0)
      .gte('expires_at', new Date().toISOString())
      .order('expires_at', { ascending: true })
      .limit(1);

    if (activeBundle && activeBundle.length > 0) {
      const bundle = activeBundle[0];

      // Check if bundle matches the department (or is a universal bundle)
      const { data: bundlePackage } = await supabase
        .from('bundle_packages')
        .select('department_id')
        .eq('id', bundle.bundle_id)
        .single();

      if (bundlePackage && (!bundlePackage.department_id || bundlePackage.department_id === body.department_id)) {
        fee = 0; // Session covered by bundle

        // Deduct session from bundle
        await supabase
          .from('patient_bundles')
          .update({
            sessions_remaining: bundle.sessions_remaining - 1,
          })
          .eq('id', bundle.id);
      }
    }

    // Create appointment
    const { data: appointment, error: createError } = await supabase
      .from('appointments')
      .insert({
        patient_id: patientId,
        doctor_id: body.doctor_id,
        department_id: body.department_id,
        appointment_date: body.appointment_date,
        start_time: body.start_time,
        end_time: endTime,
        type: body.type,
        fees: fee,
        notes: body.notes || null,
        status: 'pending',
        family_member_id: body.family_member_id || null,
        booked_for_name: body.booked_for_name || null,
        booked_for_relation: body.booked_for_relation || null,
      })
      .select()
      .single();

    if (createError) {
      next({ status: 500, message: createError.message });
      return;
    }

    // Auto-create telehealth session if appointment type is telehealth
    if (body.type === 'telehealth') {
      const crypto = await import('crypto');
      const roomId = `pt-clinic-${appointment.id.slice(0, 8)}-${crypto.randomBytes(4).toString('hex')}`;
      await supabase.from('telehealth_sessions').insert({
        appointment_id: appointment.id,
        room_id: roomId,
      });
    }

    // Create notification for patient
    await supabase.from('notifications').insert({
      user_id: patientId,
      title: 'Appointment Booked',
      message: `Your appointment is scheduled for ${body.appointment_date} at ${body.start_time}`,
      type: 'appointment',
      link: `/appointments/${appointment.id}`,
    });

    // Send confirmation email (fire-and-forget)
    const { data: patientProfile } = await supabase.from('profiles').select('full_name').eq('id', patientId).single();
    const { data: { user: authUser } } = await supabase.auth.admin.getUserById(patientId);
    if (authUser?.email) {
      const { data: doctorProfile } = await supabase.from('profiles').select('full_name').eq('id', doctor.user_id).single();
      sendEmail(
        authUser.email,
        'Appointment Confirmed - PT Clinic',
        appointmentConfirmationEmail(
          patientProfile?.full_name || 'Patient',
          doctorProfile?.full_name || 'Doctor',
          body.appointment_date,
          body.start_time,
          body.type,
          fee
        )
      );
    }

    res.status(201).json({ appointment });
  } catch (err) {
    next(err);
  }
}

export async function listAppointments(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { status, date_from, date_to, page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let query = supabase
      .from('appointments')
      .select(`
        *,
        doctors:doctor_id (
          id, title, specialization, consultation_fee,
          profiles:user_id ( full_name, avatar_url )
        ),
        departments:department_id ( id, name, slug ),
        patient_profiles:patient_id ( full_name, phone, avatar_url )
      `, { count: 'exact' })
      .range(offset, offset + limitNum - 1)
      .order('appointment_date', { ascending: false })
      .order('start_time', { ascending: false });

    // Scope by role
    if (user.role === 'patient') {
      query = query.eq('patient_id', user.id);
    } else if (user.role === 'doctor') {
      // Get doctor record
      const { data: doctorRec } = await supabase
        .from('doctors')
        .select('id')
        .eq('user_id', user.id)
        .single();
      if (doctorRec) {
        query = query.eq('doctor_id', doctorRec.id);
      }
    }
    // admin sees all

    if (status) {
      const statusStr = status as string;
      if (statusStr.includes(',')) {
        query = query.in('status', statusStr.split(',').map(s => s.trim()));
      } else {
        query = query.eq('status', statusStr);
      }
    }
    if (date_from) {
      query = query.gte('appointment_date', date_from as string);
    }
    if (date_to) {
      query = query.lte('appointment_date', date_to as string);
    }

    const { data, error, count } = await query;

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({
      appointments: data || [],
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count || 0,
        total_pages: Math.ceil((count || 0) / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAppointmentById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { id } = req.params;

    const { data: appointment, error } = await supabase
      .from('appointments')
      .select(`
        *,
        doctors:doctor_id (
          id, specialization, consultation_fee, follow_up_fee,
          profiles:user_id ( full_name, avatar_url, phone )
        ),
        departments:department_id ( id, name, slug ),
        patient_profiles:patient_id ( full_name, phone, avatar_url )
      `)
      .eq('id', id)
      .single();

    if (error || !appointment) {
      next({ status: 404, message: 'Appointment not found' });
      return;
    }

    // Authorization check
    if (user.role === 'patient' && appointment.patient_id !== user.id) {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    res.json({ appointment });
  } catch (err) {
    next(err);
  }
}

export async function updateAppointment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { id } = req.params;
    const body = updateAppointmentSchema.parse(req.body);

    // Get existing appointment
    const { data: existing } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', id)
      .single();

    if (!existing) {
      next({ status: 404, message: 'Appointment not found' });
      return;
    }

    if (user.role === 'patient' && existing.patient_id !== user.id) {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    if (['completed', 'cancelled'].includes(existing.status)) {
      next({ status: 400, message: 'Cannot modify a completed or cancelled appointment' });
      return;
    }

    const updateData: Record<string, unknown> = {};

    if (body.status === 'cancelled') {
      updateData.status = 'cancelled';
      updateData.cancellation_reason = body.cancellation_reason || null;

      // If appointment was covered by a bundle (fees = 0), refund the session
      if (existing.fees === 0) {
        const { data: bundles } = await supabase
          .from('patient_bundles')
          .select('*')
          .eq('patient_id', existing.patient_id)
          .order('purchased_at', { ascending: false })
          .limit(1);

        if (bundles && bundles.length > 0) {
          await supabase
            .from('patient_bundles')
            .update({
              sessions_remaining: bundles[0].sessions_remaining + 1,
            })
            .eq('id', bundles[0].id);
        }
      }
    }

    // Rescheduling
    if (body.appointment_date) {
      updateData.appointment_date = body.appointment_date;
    }
    if (body.start_time) {
      updateData.start_time = body.start_time;

      // Recalculate end time
      const { data: doctor } = await supabase
        .from('doctors')
        .select('id')
        .eq('id', existing.doctor_id)
        .single();

      // Get slot duration from doctor_availability
      const rescheduleDate = parse(body.appointment_date || existing.appointment_date, 'yyyy-MM-dd', new Date());
      const rescheduleDayOfWeek = rescheduleDate.getDay();
      const { data: reschAvail } = await supabase
        .from('doctor_availability')
        .select('slot_duration_minutes')
        .eq('doctor_id', existing.doctor_id)
        .eq('day_of_week', rescheduleDayOfWeek)
        .eq('is_active', true)
        .limit(1)
        .single();
      const slotDuration = reschAvail?.slot_duration_minutes || 30;
      const startRef = parse(body.start_time, 'HH:mm', new Date());
      updateData.end_time = format(addMinutes(startRef, slotDuration), 'HH:mm');

      // Check double-booking for new time
      const checkDate = body.appointment_date || existing.appointment_date;
      const { data: conflict } = await supabase
        .from('appointments')
        .select('id')
        .eq('doctor_id', existing.doctor_id)
        .eq('appointment_date', checkDate)
        .eq('start_time', body.start_time)
        .neq('id', id)
        .in('status', ['pending', 'confirmed'])
        .limit(1);

      if (conflict && conflict.length > 0) {
        next({ status: 409, message: 'The new time slot is already booked' });
        return;
      }
    }

    updateData.updated_at = new Date().toISOString();

    const { data: updated, error } = await supabase
      .from('appointments')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    // Send cancellation email (fire-and-forget)
    if (body.status === 'cancelled') {
      const { data: { user: authUser } } = await supabase.auth.admin.getUserById(existing.patient_id);
      if (authUser?.email) {
        const { data: patientProfile } = await supabase.from('profiles').select('full_name').eq('id', existing.patient_id).single();
        const { data: doctorRec } = await supabase.from('doctors').select('user_id').eq('id', existing.doctor_id).single();
        if (doctorRec) {
          const { data: doctorProfile } = await supabase.from('profiles').select('full_name').eq('id', doctorRec.user_id).single();
          sendEmail(
            authUser.email,
            'Appointment Cancelled - PT Clinic',
            appointmentCancelledEmail(
              patientProfile?.full_name || 'Patient',
              doctorProfile?.full_name || 'Doctor',
              existing.appointment_date,
              existing.start_time,
              body.cancellation_reason
            )
          );
        }
      }
    }

    res.json({ appointment: updated });
  } catch (err) {
    next(err);
  }
}

export async function updateAppointmentStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const body = updateStatusSchema.parse(req.body);

    const { data: existing } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', id)
      .single();

    if (!existing) {
      next({ status: 404, message: 'Appointment not found' });
      return;
    }

    const updateData: Record<string, unknown> = {
      status: body.status,
      updated_at: new Date().toISOString(),
    };

    if (body.notes) {
      updateData.notes = body.notes;
    }

    const { data: updated, error } = await supabase
      .from('appointments')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    // Notify patient of status change
    await supabase.from('notifications').insert({
      user_id: existing.patient_id,
      title: 'Appointment Updated',
      message: `Your appointment status has been updated to: ${body.status}`,
      type: 'appointment',
      link: `/appointments/${id}`,
    });

    // Send status update email (fire-and-forget)
    const { data: { user: statusAuthUser } } = await supabase.auth.admin.getUserById(existing.patient_id);
    if (statusAuthUser?.email) {
      const { data: statusPatientProfile } = await supabase.from('profiles').select('full_name').eq('id', existing.patient_id).single();
      const { data: statusDoctorRec } = await supabase.from('doctors').select('user_id').eq('id', existing.doctor_id).single();
      if (statusDoctorRec) {
        const { data: statusDoctorProfile } = await supabase.from('profiles').select('full_name').eq('id', statusDoctorRec.user_id).single();
        sendEmail(
          statusAuthUser.email,
          'Appointment Updated - PT Clinic',
          appointmentStatusUpdateEmail(
            statusPatientProfile?.full_name || 'Patient',
            statusDoctorProfile?.full_name || 'Doctor',
            existing.appointment_date,
            body.status
          )
        );
      }
    }

    res.json({ appointment: updated });
  } catch (err) {
    next(err);
  }
}
