import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import type { AuthRequest } from '../types';

// --- Validation schemas ---

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().min(1),
  role: z.enum(['patient', 'doctor', 'admin']),
  phone: z.string().optional(),
});

const updateUserSchema = z.object({
  full_name: z.string().optional(),
  role: z.enum(['patient', 'doctor', 'admin']).optional(),
  phone: z.string().optional(),
  is_active: z.boolean().optional(),
});

const createDoctorSchema = z.object({
  user_id: z.string().uuid(),
  department_id: z.string().uuid(),
  specialization: z.string().min(1),
  qualifications: z.array(z.string()).default([]),
  bio: z.string().optional(),
  consultation_fee: z.number().positive(),
  follow_up_fee: z.number().positive(),
  slot_duration: z.number().int().min(10).max(120).default(30),
});

const updateDoctorSchema = z.object({
  department_id: z.string().uuid().optional(),
  specialization: z.string().optional(),
  qualifications: z.array(z.string()).optional(),
  bio: z.string().optional(),
  consultation_fee: z.number().positive().optional(),
  follow_up_fee: z.number().positive().optional(),
  slot_duration: z.number().int().min(10).max(120).optional(),
  is_active: z.boolean().optional(),
});

const createDepartmentSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional(),
  icon: z.string().optional(),
});

const updateDepartmentSchema = z.object({
  name: z.string().optional(),
  slug: z.string().optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  is_active: z.boolean().optional(),
});

const createBundleSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  department_id: z.string().uuid().optional(),
  total_sessions: z.number().int().positive(),
  price: z.number().positive(),
  validity_days: z.number().int().positive(),
});

const updateBundleSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  department_id: z.string().uuid().optional(),
  total_sessions: z.number().int().positive().optional(),
  price: z.number().positive().optional(),
  validity_days: z.number().int().positive().optional(),
  is_active: z.boolean().optional(),
});

// --- Dashboard Stats ---

export async function getStats(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const today = format(new Date(), 'yyyy-MM-dd');
    const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd');
    const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd');

    // Total patients
    const { count: totalPatients } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'patient');

    // Total doctors
    const { count: totalDoctors } = await supabase
      .from('doctors')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);

    // Appointments today
    const { count: appointmentsToday } = await supabase
      .from('appointments')
      .select('id', { count: 'exact', head: true })
      .eq('appointment_date', today);

    // Monthly revenue
    const { data: monthlyAppointments } = await supabase
      .from('appointments')
      .select('fee')
      .gte('appointment_date', monthStart)
      .lte('appointment_date', monthEnd)
      .in('status', ['completed', 'confirmed', 'scheduled']);

    const monthlyRevenue = (monthlyAppointments || []).reduce(
      (sum, a) => sum + (a.fee || 0), 0
    );

    // Total appointments this month
    const { count: monthlyAppointmentCount } = await supabase
      .from('appointments')
      .select('id', { count: 'exact', head: true })
      .gte('appointment_date', monthStart)
      .lte('appointment_date', monthEnd);

    // Active bundles
    const { count: activeBundles } = await supabase
      .from('patient_bundles')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true)
      .gt('sessions_remaining', 0);

    // Recent appointments (last 5)
    const { data: recentAppointments } = await supabase
      .from('appointments')
      .select(`
        id, appointment_date, start_time, status, fee,
        patient_profiles:patient_id ( full_name ),
        doctors:doctor_id ( profiles:user_id ( full_name ) )
      `)
      .order('created_at', { ascending: false })
      .limit(5);

    res.json({
      stats: {
        total_patients: totalPatients || 0,
        total_doctors: totalDoctors || 0,
        appointments_today: appointmentsToday || 0,
        monthly_revenue: monthlyRevenue,
        monthly_appointments: monthlyAppointmentCount || 0,
        active_bundles: activeBundles || 0,
      },
      recent_appointments: recentAppointments || [],
    });
  } catch (err) {
    next(err);
  }
}

// --- User CRUD ---

export async function listUsers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { role, search, page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let query = supabase
      .from('profiles')
      .select('*', { count: 'exact' })
      .range(offset, offset + limitNum - 1)
      .order('created_at', { ascending: false });

    if (role) query = query.eq('role', role as string);
    if (search) query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);

    const { data, error, count } = await query;

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({
      users: data || [],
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

export async function createUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createUserSchema.parse(req.body);

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: { full_name: body.full_name },
      app_metadata: { role: body.role },
    });

    if (authError) {
      next({ status: 400, message: authError.message });
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        email: body.email,
        full_name: body.full_name,
        phone: body.phone || null,
        role: body.role,
      })
      .select()
      .single();

    if (profileError) {
      console.error('Profile creation error:', profileError);
    }

    res.status(201).json({ user: profile || { id: authData.user.id, ...body } });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const body = updateUserSchema.parse(req.body);

    const updateData: Record<string, unknown> = {
      ...body,
      updated_at: new Date().toISOString(),
    };

    const { data: profile, error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error || !profile) {
      next({ status: 404, message: 'User not found' });
      return;
    }

    // Update role in auth metadata if changed
    if (body.role) {
      await supabase.auth.admin.updateUserById(id, {
        app_metadata: { role: body.role },
      });
    }

    res.json({ user: profile });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;

    // Soft delete: deactivate profile
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (profileError) {
      next({ status: 500, message: profileError.message });
      return;
    }

    // Ban user in auth
    await supabase.auth.admin.updateUserById(id, { ban_duration: '876000h' }); // ~100 years

    res.json({ message: 'User deactivated' });
  } catch (err) {
    next(err);
  }
}

// --- Doctor CRUD ---

export async function adminListDoctors(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const { data, error, count } = await supabase
      .from('doctors')
      .select(`
        *,
        profiles:user_id ( full_name, email, avatar_url ),
        departments:department_id ( id, name )
      `, { count: 'exact' })
      .range(offset, offset + limitNum - 1)
      .order('created_at', { ascending: false });

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({
      doctors: data || [],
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

export async function adminCreateDoctor(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createDoctorSchema.parse(req.body);

    const { data: doctor, error } = await supabase
      .from('doctors')
      .insert({
        user_id: body.user_id,
        department_id: body.department_id,
        specialization: body.specialization,
        qualifications: body.qualifications,
        bio: body.bio || null,
        consultation_fee: body.consultation_fee,
        follow_up_fee: body.follow_up_fee,
        slot_duration: body.slot_duration,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    // Update user role to doctor
    await supabase.from('profiles').update({ role: 'doctor' }).eq('id', body.user_id);
    await supabase.auth.admin.updateUserById(body.user_id, {
      app_metadata: { role: 'doctor' },
    });

    res.status(201).json({ doctor });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateDoctor(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const body = updateDoctorSchema.parse(req.body);

    const { data: doctor, error } = await supabase
      .from('doctors')
      .update({ ...body, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error || !doctor) {
      next({ status: 404, message: 'Doctor not found' });
      return;
    }

    res.json({ doctor });
  } catch (err) {
    next(err);
  }
}

export async function adminDeleteDoctor(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('doctors')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ message: 'Doctor deactivated' });
  } catch (err) {
    next(err);
  }
}

// --- Department CRUD ---

export async function adminListDepartments(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .order('name');

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ departments: data || [] });
  } catch (err) {
    next(err);
  }
}

export async function adminCreateDepartment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createDepartmentSchema.parse(req.body);

    const { data: department, error } = await supabase
      .from('departments')
      .insert({
        name: body.name,
        slug: body.slug,
        description: body.description || null,
        icon: body.icon || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.status(201).json({ department });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateDepartment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const body = updateDepartmentSchema.parse(req.body);

    const { data: department, error } = await supabase
      .from('departments')
      .update({ ...body, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error || !department) {
      next({ status: 404, message: 'Department not found' });
      return;
    }

    res.json({ department });
  } catch (err) {
    next(err);
  }
}

export async function adminDeleteDepartment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('departments')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ message: 'Department deactivated' });
  } catch (err) {
    next(err);
  }
}

// --- Bundle CRUD ---

export async function adminListBundles(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { data, error } = await supabase
      .from('bundle_packages')
      .select(`
        *,
        departments:department_id ( id, name )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ bundles: data || [] });
  } catch (err) {
    next(err);
  }
}

export async function adminCreateBundle(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = createBundleSchema.parse(req.body);

    const { data: bundle, error } = await supabase
      .from('bundle_packages')
      .insert({
        name: body.name,
        description: body.description || null,
        department_id: body.department_id || null,
        total_sessions: body.total_sessions,
        price: body.price,
        validity_days: body.validity_days,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.status(201).json({ bundle });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateBundle(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const body = updateBundleSchema.parse(req.body);

    const { data: bundle, error } = await supabase
      .from('bundle_packages')
      .update({ ...body, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error || !bundle) {
      next({ status: 404, message: 'Bundle not found' });
      return;
    }

    res.json({ bundle });
  } catch (err) {
    next(err);
  }
}

export async function adminDeleteBundle(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('bundle_packages')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      next({ status: 500, message: error.message });
      return;
    }

    res.json({ message: 'Bundle deactivated' });
  } catch (err) {
    next(err);
  }
}

// --- All Appointments ---

export async function adminListAppointments(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { status, date_from, date_to, doctor_id, page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let query = supabase
      .from('appointments')
      .select(`
        *,
        patient_profiles:patient_id ( full_name, email ),
        doctors:doctor_id (
          id, specialization,
          profiles:user_id ( full_name )
        ),
        departments:department_id ( id, name )
      `, { count: 'exact' })
      .range(offset, offset + limitNum - 1)
      .order('appointment_date', { ascending: false })
      .order('start_time', { ascending: false });

    if (status) query = query.eq('status', status as string);
    if (date_from) query = query.gte('appointment_date', date_from as string);
    if (date_to) query = query.lte('appointment_date', date_to as string);
    if (doctor_id) query = query.eq('doctor_id', doctor_id as string);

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

// --- Reports ---

export async function getReports(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { period = 'month' } = req.query;
    const today = new Date();
    const monthStart = format(startOfMonth(today), 'yyyy-MM-dd');
    const monthEnd = format(endOfMonth(today), 'yyyy-MM-dd');

    // Revenue report
    const { data: revenueData } = await supabase
      .from('appointments')
      .select('fee, appointment_date, status, department_id')
      .gte('appointment_date', monthStart)
      .lte('appointment_date', monthEnd)
      .in('status', ['completed', 'confirmed', 'scheduled']);

    const totalRevenue = (revenueData || []).reduce((sum, a) => sum + (a.fee || 0), 0);
    const completedRevenue = (revenueData || [])
      .filter((a) => a.status === 'completed')
      .reduce((sum, a) => sum + (a.fee || 0), 0);

    // Revenue by department
    const revenueByDept: Record<string, number> = {};
    for (const a of revenueData || []) {
      const dept = a.department_id || 'unknown';
      revenueByDept[dept] = (revenueByDept[dept] || 0) + (a.fee || 0);
    }

    // Utilization report - appointments per doctor
    const { data: doctorAppointments } = await supabase
      .from('appointments')
      .select('doctor_id')
      .gte('appointment_date', monthStart)
      .lte('appointment_date', monthEnd)
      .in('status', ['completed', 'confirmed', 'scheduled']);

    const appointmentsPerDoctor: Record<string, number> = {};
    for (const a of doctorAppointments || []) {
      appointmentsPerDoctor[a.doctor_id] = (appointmentsPerDoctor[a.doctor_id] || 0) + 1;
    }

    // Appointment status breakdown
    const { data: statusBreakdown } = await supabase
      .from('appointments')
      .select('status')
      .gte('appointment_date', monthStart)
      .lte('appointment_date', monthEnd);

    const statusCounts: Record<string, number> = {};
    for (const a of statusBreakdown || []) {
      statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
    }

    // Bundle sales this month
    const { data: bundleSales } = await supabase
      .from('patient_bundles')
      .select(`
        id,
        bundle_packages:bundle_id ( price )
      `)
      .gte('purchased_at', new Date(monthStart).toISOString())
      .lte('purchased_at', new Date(monthEnd + 'T23:59:59').toISOString());

    const bundleRevenue = (bundleSales || []).reduce(
      (sum, b) => sum + ((b.bundle_packages as any)?.price || 0), 0
    );

    res.json({
      period: `${monthStart} to ${monthEnd}`,
      revenue: {
        total: totalRevenue,
        completed: completedRevenue,
        bundle_sales: bundleRevenue,
        by_department: revenueByDept,
      },
      utilization: {
        appointments_per_doctor: appointmentsPerDoctor,
      },
      appointment_breakdown: statusCounts,
    });
  } catch (err) {
    next(err);
  }
}
