import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import type { AuthRequest } from '../types';

const updateProfileSchema = z.object({
  full_name: z.string().min(1).optional(),
  phone: z.string().optional(),
  date_of_birth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  address: z.string().optional(),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
  blood_group: z.string().optional(),
  allergies: z.array(z.string()).optional(),
  avatar_url: z.string().url().optional(),
});

export async function getProfile(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      next({ status: 404, message: 'Profile not found' });
      return;
    }

    res.json({ profile });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const body = updateProfileSchema.parse(req.body);

    const { data: profile, error } = await supabase
      .from('profiles')
      .update({
        ...body,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ profile });
  } catch (err) {
    next(err);
  }
}

export async function getDashboard(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const today = format(new Date(), 'yyyy-MM-dd');

    // Upcoming appointments
    const { data: upcomingAppointments } = await supabase
      .from('appointments')
      .select(`
        *,
        doctors:doctor_id (
          id, specialization,
          profiles:user_id ( full_name, avatar_url )
        ),
        departments:department_id ( id, name )
      `)
      .eq('patient_id', userId)
      .gte('appointment_date', today)
      .in('status', ['scheduled', 'confirmed'])
      .order('appointment_date')
      .order('start_time')
      .limit(5);

    // Total appointments
    const { count: totalAppointments } = await supabase
      .from('appointments')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', userId);

    // Completed appointments
    const { count: completedAppointments } = await supabase
      .from('appointments')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', userId)
      .eq('status', 'completed');

    // Active bundles
    const { data: activeBundles } = await supabase
      .from('patient_bundles')
      .select(`
        *,
        bundle_packages:bundle_id ( name, total_sessions )
      `)
      .eq('patient_id', userId)
      .eq('is_active', true)
      .gt('sessions_remaining', 0)
      .gte('expires_at', new Date().toISOString());

    // Recent prescriptions
    const { data: recentPrescriptions } = await supabase
      .from('prescriptions')
      .select(`
        id, created_at, is_released,
        doctors:doctor_id (
          profiles:user_id ( full_name )
        )
      `)
      .eq('patient_id', userId)
      .order('created_at', { ascending: false })
      .limit(3);

    // Unread notifications count
    const { count: unreadNotifications } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    res.json({
      upcoming_appointments: upcomingAppointments || [],
      stats: {
        total_appointments: totalAppointments || 0,
        completed_appointments: completedAppointments || 0,
        active_bundles: activeBundles?.length || 0,
        unread_notifications: unreadNotifications || 0,
      },
      active_bundles: activeBundles || [],
      recent_prescriptions: recentPrescriptions || [],
    });
  } catch (err) {
    next(err);
  }
}
