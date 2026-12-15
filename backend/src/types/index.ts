/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import type { Request } from 'express';

export interface User {
  id: string;
  email: string;
  role: 'patient' | 'doctor' | 'admin';
  full_name: string;
}

export interface AuthRequest extends Request {
  user?: User;
}

export interface Department {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon_url: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export interface Doctor {
  id: string;
  user_id: string;
  department_id: string;
  title: string | null;
  specialization: string | null;
  bio: string | null;
  experience_years: number | null;
  consultation_fee: number | null;
  follow_up_fee: number | null;
  is_active: boolean;
  rating: number;
  total_ratings: number;
  created_at: string;
}

export interface DoctorAvailability {
  id: string;
  doctor_id: string;
  day_of_week: number; // 0=Sunday, 6=Saturday
  start_time: string;  // "09:00"
  end_time: string;    // "17:00"
  slot_duration_minutes: number;
  is_active: boolean;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  department_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  type: 'in_person' | 'telehealth';
  fees: number;
  payment_status: string;
  notes: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecord {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id: string;
  diagnosis: string | null;
  treatment_plan: string | null;
  notes: string | null;
  attachments: unknown[];
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordVersion {
  id: string;
  record_id: string;
  diagnosis: string | null;
  treatment_plan: string | null;
  notes: string | null;
  changed_by: string;
  version_number: number;
  created_at: string;
}

export interface Prescription {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id: string;
  medications: PrescriptionMedication[];
  notes: string | null;
  is_released: boolean;
  released_at: string | null;
  created_at: string;
}

export interface PrescriptionMedication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  notes?: string;
}

export interface BundlePackage {
  id: string;
  name: string;
  description: string | null;
  department_id: string | null;
  session_count: number;
  price: number;
  discount_pct: number;
  is_active: boolean;
  created_at: string;
}

export interface PatientBundle {
  id: string;
  patient_id: string;
  bundle_id: string;
  sessions_remaining: number;
  purchased_at: string;
  expires_at: string | null;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'appointment' | 'prescription' | 'general' | 'reminder' | 'bundle';
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export interface TelehealthSession {
  id: string;
  appointment_id: string;
  room_id: string;
  started_at: string | null;
  ended_at: string | null;
  session_notes: string | null;
}

export interface TimeSlot {
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}
