/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';

export async function listDepartments(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ departments: data });
  } catch (err) {
    next(err);
  }
}

export async function getDepartmentBySlug(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { slug } = req.params;

    const { data: department, error } = await supabase
      .from('departments')
      .select('*')
      .eq('slug', slug)
      .eq('is_active', true)
      .single();

    if (error || !department) {
      next({ status: 404, message: 'Department not found' });
      return;
    }

    // Get doctors in this department
    const { data: doctors } = await supabase
      .from('doctors')
      .select(`
        *,
        profiles:user_id ( full_name, avatar_url )
      `)
      .eq('department_id', department.id)
      .eq('is_active', true)
      .order('created_at');

    res.json({
      department,
      doctors: doctors || [],
    });
  } catch (err) {
    next(err);
  }
}
