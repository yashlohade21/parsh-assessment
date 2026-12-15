/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import { addDays } from 'date-fns';
import type { AuthRequest } from '../types';

const purchaseBundleSchema = z.object({
  bundle_id: z.string().uuid(),
});

export async function listBundles(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { department_id } = req.query;

    let query = supabase
      .from('bundle_packages')
      .select(`
        *,
        departments:department_id ( id, name, slug )
      `)
      .eq('is_active', true)
      .order('price');

    if (department_id) {
      query = query.eq('department_id', department_id as string);
    }

    const { data, error } = await query;

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ bundles: data || [] });
  } catch (err) {
    next(err);
  }
}

export async function purchaseBundle(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const body = purchaseBundleSchema.parse(req.body);

    // Get bundle details
    const { data: bundlePackage, error: bundleError } = await supabase
      .from('bundle_packages')
      .select('*')
      .eq('id', body.bundle_id)
      .eq('is_active', true)
      .single();

    if (bundleError || !bundlePackage) {
      next({ status: 404, message: 'Bundle package not found or not available' });
      return;
    }

    const expiresAt = addDays(new Date(), 365); // 1 year from purchase

    const { data: patientBundle, error: createError } = await supabase
      .from('patient_bundles')
      .insert({
        patient_id: userId,
        bundle_id: bundlePackage.id,
        sessions_remaining: bundlePackage.session_count,
        purchased_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
      })
      .select(`
        *,
        bundle_packages:bundle_id ( name, session_count, price )
      `)
      .single();

    if (createError) {
      next({ status: 500, message: createError.message });
      return;
    }

    // Notify patient
    await supabase.from('notifications').insert({
      user_id: userId,
      title: 'Bundle Purchased',
      message: `You have purchased "${bundlePackage.name}" with ${bundlePackage.session_count} sessions.`,
      type: 'bundle',
      link: `/bundles/${patientBundle.id}`,
    });

    res.status(201).json({ bundle: patientBundle });
  } catch (err) {
    next(err);
  }
}

export async function getMyBundles(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;

    const { data, error } = await supabase
      .from('patient_bundles')
      .select(`
        *,
        bundle_packages:bundle_id ( name, session_count, price, departments:department_id ( id, name ) )
      `)
      .eq('patient_id', userId)
      .order('purchased_at', { ascending: false });

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    // Separate active and expired bundles
    const now = new Date().toISOString();
    const active = (data || []).filter(
      (b) => b.sessions_remaining > 0 && b.expires_at >= now
    );
    const expired = (data || []).filter(
      (b) => b.sessions_remaining <= 0 || b.expires_at < now
    );

    res.json({
      active_bundles: active,
      expired_bundles: expired,
      total: data?.length || 0,
    });
  } catch (err) {
    next(err);
  }
}
