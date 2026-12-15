/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';

const familyMemberSchema = z.object({
  full_name: z.string().min(1, 'Full name is required'),
  relationship: z.enum(['spouse', 'child', 'parent', 'sibling', 'other']),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  phone: z.string().optional(),
  notes: z.string().optional(),
});

const updateFamilyMemberSchema = familyMemberSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' }
);

export async function listFamilyMembers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patientId = req.user!.id;

    const { data, error } = await supabase
      .from('family_members')
      .select('*')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: true });

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ family_members: data || [] });
  } catch (err) {
    next(err);
  }
}

export async function addFamilyMember(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patientId = req.user!.id;
    const body = familyMemberSchema.parse(req.body);

    const { data, error } = await supabase
      .from('family_members')
      .insert({
        patient_id: patientId,
        full_name: body.full_name,
        relationship: body.relationship,
        date_of_birth: body.date_of_birth || null,
        gender: body.gender || null,
        phone: body.phone || null,
        notes: body.notes || null,
      })
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.status(201).json({ family_member: data });
  } catch (err) {
    next(err);
  }
}

export async function updateFamilyMember(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patientId = req.user!.id;
    const { id } = req.params;
    const body = updateFamilyMemberSchema.parse(req.body);

    // Verify ownership
    const { data: existing } = await supabase
      .from('family_members')
      .select('id')
      .eq('id', id)
      .eq('patient_id', patientId)
      .single();

    if (!existing) {
      next({ status: 404, message: 'Family member not found' });
      return;
    }

    const updateData: Record<string, unknown> = { ...body, updated_at: new Date().toISOString() };

    const { data, error } = await supabase
      .from('family_members')
      .update(updateData)
      .eq('id', id)
      .eq('patient_id', patientId)
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ family_member: data });
  } catch (err) {
    next(err);
  }
}

export async function deleteFamilyMember(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patientId = req.user!.id;
    const { id } = req.params;

    // Verify ownership
    const { data: existing } = await supabase
      .from('family_members')
      .select('id')
      .eq('id', id)
      .eq('patient_id', patientId)
      .single();

    if (!existing) {
      next({ status: 404, message: 'Family member not found' });
      return;
    }

    const { error } = await supabase
      .from('family_members')
      .delete()
      .eq('id', id)
      .eq('patient_id', patientId);

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ message: 'Family member deleted successfully' });
  } catch (err) {
    next(err);
  }
}
