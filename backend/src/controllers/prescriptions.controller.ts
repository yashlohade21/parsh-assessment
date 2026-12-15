import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';

const medicationSchema = z.object({
  name: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.string().min(1),
  duration: z.string().min(1),
  notes: z.string().optional(),
});

const createPrescriptionSchema = z.object({
  patient_id: z.string().uuid(),
  appointment_id: z.string().uuid().optional(),
  medications: z.array(medicationSchema).min(1, 'At least one medication is required'),
  instructions: z.string().optional(),
});

export async function listPrescriptions(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let query = supabase
      .from('prescriptions')
      .select(`
        *,
        doctors:doctor_id (
          id, specialization,
          profiles:user_id ( full_name )
        ),
        patient_profiles:patient_id ( full_name, email )
      `, { count: 'exact' })
      .range(offset, offset + limitNum - 1)
      .order('created_at', { ascending: false });

    if (user.role === 'patient') {
      query = query.eq('patient_id', user.id).eq('is_released', true);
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
      prescriptions: data || [],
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

export async function createPrescription(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const body = createPrescriptionSchema.parse(req.body);

    // Get doctor record
    const { data: doctorRec } = await supabase
      .from('doctors')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!doctorRec) {
      next({ status: 403, message: 'Doctor profile not found' });
      return;
    }

    const { data: prescription, error } = await supabase
      .from('prescriptions')
      .insert({
        patient_id: body.patient_id,
        doctor_id: doctorRec.id,
        appointment_id: body.appointment_id || null,
        medications: body.medications,
        instructions: body.instructions || null,
        is_released: false,
      })
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.status(201).json({ prescription });
  } catch (err) {
    next(err);
  }
}

export async function releasePrescription(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { id } = req.params;

    // Verify the prescription belongs to this doctor
    const { data: doctorRec } = await supabase
      .from('doctors')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!doctorRec) {
      next({ status: 403, message: 'Doctor profile not found' });
      return;
    }

    const { data: existing } = await supabase
      .from('prescriptions')
      .select('*')
      .eq('id', id)
      .single();

    if (!existing) {
      next({ status: 404, message: 'Prescription not found' });
      return;
    }

    // Admin or the prescribing doctor can release
    if (user.role !== 'admin' && existing.doctor_id !== doctorRec.id) {
      next({ status: 403, message: 'Only the prescribing doctor can release this prescription' });
      return;
    }

    const { data: prescription, error } = await supabase
      .from('prescriptions')
      .update({
        is_released: true,
        released_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    // Notify patient
    await supabase.from('notifications').insert({
      user_id: existing.patient_id,
      title: 'Prescription Released',
      message: 'Your prescription has been released and is now available to view.',
      type: 'prescription',
      metadata: { prescription_id: id },
    });

    res.json({ prescription });
  } catch (err) {
    next(err);
  }
}
