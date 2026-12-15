/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase';
import { parse, format, addMinutes, isBefore, isEqual } from 'date-fns';
import type { AuthRequest, TimeSlot } from '../types';

export async function listDoctors(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { department, search, page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let query = supabase
      .from('doctors')
      .select(`
        *,
        profiles:user_id ( full_name, avatar_url ),
        departments:department_id ( id, name, slug )
      `, { count: 'exact' })
      .eq('is_active', true)
      .range(offset, offset + limitNum - 1)
      .order('created_at');

    if (department) {
      const deptStr = department as string;
      // Support both UUID and slug
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(deptStr);
      if (isUuid) {
        query = query.eq('department_id', deptStr);
      } else {
        // Look up department by slug
        const { data: dept } = await supabase
          .from('departments')
          .select('id')
          .eq('slug', deptStr)
          .single();
        if (dept) {
          query = query.eq('department_id', dept.id);
        } else {
          res.json({ doctors: [], pagination: { page: 1, limit: limitNum, total: 0, total_pages: 0 } });
          return;
        }
      }
    }

    if (search) {
      query = query.or(`specialization.ilike.%${search}%,bio.ilike.%${search}%`);
    }

    const { data, error, count } = await query;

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

export async function getDoctorById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const { data: doctor, error } = await supabase
      .from('doctors')
      .select(`
        *,
        profiles:user_id ( full_name, avatar_url, phone ),
        departments:department_id ( id, name, slug )
      `)
      .eq('id', id)
      .single();

    if (error || !doctor) {
      next({ status: 404, message: 'Doctor not found' });
      return;
    }

    // Get availability schedule
    const { data: availability } = await supabase
      .from('doctor_availability')
      .select('*')
      .eq('doctor_id', id)
      .eq('is_active', true)
      .order('day_of_week');

    res.json({
      doctor,
      availability: availability || [],
    });
  } catch (err) {
    next(err);
  }
}

export async function getAvailableSlots(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date || typeof date !== 'string') {
      next({ status: 400, message: 'date query parameter is required (YYYY-MM-DD)' });
      return;
    }

    // Validate date format
    const appointmentDate = parse(date, 'yyyy-MM-dd', new Date());
    if (isNaN(appointmentDate.getTime())) {
      next({ status: 400, message: 'Invalid date format. Use YYYY-MM-DD' });
      return;
    }

    const dayOfWeek = appointmentDate.getDay(); // 0=Sunday

    // Get doctor info
    const { data: doctor, error: docError } = await supabase
      .from('doctors')
      .select('id')
      .eq('id', id)
      .single();

    if (docError || !doctor) {
      next({ status: 404, message: 'Doctor not found' });
      return;
    }

    // Get availability for this day of week
    const { data: availability } = await supabase
      .from('doctor_availability')
      .select('*')
      .eq('doctor_id', id)
      .eq('day_of_week', dayOfWeek)
      .eq('is_active', true);

    if (!availability || availability.length === 0) {
      res.json({ date, slots: [], message: 'Doctor is not available on this day' });
      return;
    }

    // Get booked appointments for this date
    const { data: bookedAppointments } = await supabase
      .from('appointments')
      .select('start_time, end_time')
      .eq('doctor_id', id)
      .eq('appointment_date', date)
      .in('status', ['pending', 'confirmed']);

    const bookedTimes = new Set(
      (bookedAppointments || []).map((a) => a.start_time)
    );

    // Generate all possible slots from each availability window
    const slots: TimeSlot[] = [];
    for (const avail of availability) {
      const slotDuration = avail.slot_duration_minutes || 30;
      const startRef = new Date(`2000-01-01T${avail.start_time}`);
      const endRef = new Date(`2000-01-01T${avail.end_time}`);

      let current = startRef;
      while (isBefore(current, endRef) || isEqual(current, endRef)) {
        const slotEnd = addMinutes(current, slotDuration);
        if (isBefore(endRef, slotEnd)) break;

        const startStr = format(current, 'HH:mm');
        const endStr = format(slotEnd, 'HH:mm');

        slots.push({
          start_time: startStr,
          end_time: endStr,
          is_available: !bookedTimes.has(startStr),
        });

        current = slotEnd;
      }
    }

    // Return only available slots
    const availableSlots = slots.filter((s) => s.is_available);

    res.json({
      date,
      doctor_id: id,
      total_slots: slots.length,
      available_count: availableSlots.length,
      slots: availableSlots,
    });
  } catch (err) {
    next(err);
  }
}
