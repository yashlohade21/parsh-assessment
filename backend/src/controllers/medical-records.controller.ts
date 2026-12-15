import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';

const createRecordSchema = z.object({
  patient_id: z.string().uuid(),
  appointment_id: z.string().uuid().optional(),
  diagnosis: z.string().min(1, 'Diagnosis is required'),
  treatment_plan: z.string().optional(),
  notes: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

export async function listRecords(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let query = supabase
      .from('medical_records')
      .select(`
        *,
        doctors:doctor_id (
          id,
          profiles:user_id ( full_name )
        ),
        patient_profiles:patient_id ( full_name, email )
      `, { count: 'exact' })
      .range(offset, offset + limitNum - 1)
      .order('created_at', { ascending: false });

    if (user.role === 'patient') {
      query = query.eq('patient_id', user.id);
    } else if (user.role === 'doctor') {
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

    const { data, error, count } = await query;

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({
      records: data || [],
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

export async function createRecord(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const body = createRecordSchema.parse(req.body);

    // Get doctor record for the current user
    const { data: doctorRec } = await supabase
      .from('doctors')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!doctorRec) {
      next({ status: 403, message: 'Doctor profile not found' });
      return;
    }

    const { data: record, error } = await supabase
      .from('medical_records')
      .insert({
        patient_id: body.patient_id,
        doctor_id: doctorRec.id,
        appointment_id: body.appointment_id || null,
        diagnosis: body.diagnosis,
        treatment_plan: body.treatment_plan || null,
        notes: body.notes || null,
        attachments: body.attachments || [],
      })
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    // Notify patient
    await supabase.from('notifications').insert({
      user_id: body.patient_id,
      title: 'New Medical Record',
      message: 'Your doctor has added a new medical record.',
      type: 'general',
      metadata: { record_id: record.id },
    });

    res.status(201).json({ record });
  } catch (err) {
    next(err);
  }
}

export async function getRecordById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { id } = req.params;

    const { data: record, error } = await supabase
      .from('medical_records')
      .select(`
        *,
        doctors:doctor_id (
          id, specialization,
          profiles:user_id ( full_name )
        ),
        patient_profiles:patient_id ( full_name, email )
      `)
      .eq('id', id)
      .single();

    if (error || !record) {
      next({ status: 404, message: 'Medical record not found' });
      return;
    }

    // Authorization
    if (user.role === 'patient' && record.patient_id !== user.id) {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    res.json({ record });
  } catch (err) {
    next(err);
  }
}
