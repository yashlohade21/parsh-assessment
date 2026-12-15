/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';

const createRecordSchema = z.object({
  patient_id: z.string().uuid(),
  appointment_id: z.string().uuid(),
  diagnosis: z.string().min(1, 'Diagnosis is required'),
  treatment_plan: z.string().optional(),
  notes: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

const updateRecordSchema = z.object({
  diagnosis: z.string().min(1, 'Diagnosis is required').optional(),
  treatment_plan: z.string().optional(),
  notes: z.string().optional(),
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
        patient_profiles:patient_id ( full_name )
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
        appointment_id: body.appointment_id,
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
      link: `/medical-records/${record.id}`,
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
        patient_profiles:patient_id ( full_name )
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

/**
 * Update a medical record. Before applying changes, snapshot the current
 * values into medical_record_versions so the full edit history is preserved.
 */
export async function updateRecord(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { id } = req.params;
    const body = updateRecordSchema.parse(req.body);

    // Fetch the existing record
    const { data: existing, error: fetchErr } = await supabase
      .from('medical_records')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchErr || !existing) {
      next({ status: 404, message: 'Medical record not found' });
      return;
    }

    // Authorization: only the authoring doctor or admin can update
    if (user.role === 'doctor') {
      const { data: doctorRec } = await supabase
        .from('doctors')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!doctorRec || doctorRec.id !== existing.doctor_id) {
        next({ status: 403, message: 'You can only edit your own records' });
        return;
      }
    } else if (user.role !== 'admin') {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    // Determine the next version number
    const { count: versionCount } = await supabase
      .from('medical_record_versions')
      .select('id', { count: 'exact', head: true })
      .eq('record_id', id);

    const nextVersion = (versionCount || 0) + 1;

    // Snapshot the OLD values into the versions table
    const { error: versionErr } = await supabase
      .from('medical_record_versions')
      .insert({
        record_id: id,
        diagnosis: existing.diagnosis,
        treatment_plan: existing.treatment_plan,
        notes: existing.notes,
        changed_by: user.id,
        version_number: nextVersion,
      });

    if (versionErr) {
      next({ status: 500, message: `Failed to save version: ${versionErr.message}` });
      return;
    }

    // Build the update payload (only include fields that were provided)
    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (body.diagnosis !== undefined) updatePayload.diagnosis = body.diagnosis;
    if (body.treatment_plan !== undefined) updatePayload.treatment_plan = body.treatment_plan;
    if (body.notes !== undefined) updatePayload.notes = body.notes;

    // Apply the update
    const { data: updated, error: updateErr } = await supabase
      .from('medical_records')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (updateErr) {
      next({ status: 500, message: updateErr.message });
      return;
    }

    // Notify the patient about the update
    await supabase.from('notifications').insert({
      user_id: existing.patient_id,
      title: 'Medical Record Updated',
      message: 'Your doctor has updated your medical record.',
      type: 'general',
      link: `/medical-records/${id}`,
    });

    res.json({ record: updated, version_saved: nextVersion });
  } catch (err) {
    next(err);
  }
}

/**
 * Get all version snapshots for a medical record, ordered by version_number DESC.
 * Each version represents the state of the record BEFORE an edit was applied.
 */
export async function getRecordVersions(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const { id } = req.params;

    // Verify the record exists and user has access
    const { data: record, error: recordErr } = await supabase
      .from('medical_records')
      .select('id, patient_id, doctor_id')
      .eq('id', id)
      .single();

    if (recordErr || !record) {
      next({ status: 404, message: 'Medical record not found' });
      return;
    }

    // Authorization
    if (user.role === 'patient' && record.patient_id !== user.id) {
      next({ status: 403, message: 'Access denied' });
      return;
    }

    if (user.role === 'doctor') {
      const { data: doctorRec } = await supabase
        .from('doctors')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!doctorRec || doctorRec.id !== record.doctor_id) {
        next({ status: 403, message: 'Access denied' });
        return;
      }
    }

    // Fetch versions with the editor's profile name
    const { data: versions, error: versionsErr } = await supabase
      .from('medical_record_versions')
      .select(`
        *,
        editor:changed_by ( full_name )
      `)
      .eq('record_id', id)
      .order('version_number', { ascending: false });

    if (versionsErr) {
      next({ status: 500, message: versionsErr.message });
      return;
    }

    res.json({ versions: versions || [] });
  } catch (err) {
    next(err);
  }
}
