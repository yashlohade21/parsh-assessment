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
  icon: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Doctor {
  id: string;
  user_id: string;
  department_id: string;
  specialization: string;
  qualifications: string[];
  bio: string | null;
  consultation_fee: number;
  follow_up_fee: number;
  slot_duration: number; // minutes
  is_active: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface DoctorAvailability {
  id: string;
  doctor_id: string;
  day_of_week: number; // 0=Sunday, 6=Saturday
  start_time: string;  // "09:00"
  end_time: string;    // "17:00"
  is_available: boolean;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  department_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  type: 'consultation' | 'follow_up' | 'telehealth';
  fee: number;
  notes: string | null;
  cancellation_reason: string | null;
  bundle_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecord {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id: string | null;
  diagnosis: string;
  treatment_plan: string | null;
  notes: string | null;
  attachments: string[];
  created_at: string;
  updated_at: string;
}

export interface Prescription {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id: string | null;
  medications: PrescriptionMedication[];
  instructions: string | null;
  is_released: boolean;
  released_at: string | null;
  created_at: string;
  updated_at: string;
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
  total_sessions: number;
  price: number;
  validity_days: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PatientBundle {
  id: string;
  patient_id: string;
  bundle_id: string;
  sessions_remaining: number;
  sessions_used: number;
  purchased_at: string;
  expires_at: string;
  is_active: boolean;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'appointment' | 'prescription' | 'general' | 'reminder' | 'bundle';
  is_read: boolean;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface TelehealthSession {
  id: string;
  appointment_id: string;
  room_name: string;
  room_url: string | null;
  provider: string;
  status: 'waiting' | 'active' | 'ended';
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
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
