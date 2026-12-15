/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

export type UserRole = 'patient' | 'doctor' | 'admin';

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  dob: string | null;
  gender: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon_url: string | null;
  is_active: boolean;
  display_order: number;
}

export interface Doctor {
  id: string;
  user_id: string;
  department_id: string;
  title: string;
  full_name: string;
  specialization: string;
  bio: string;
  experience_years: number;
  consultation_fee: number;
  follow_up_fee: number;
  is_active: boolean;
  rating: number;
  total_ratings: number;
  department?: Department;
  availability?: DoctorAvailability[];
}

export interface DoctorAvailability {
  id: string;
  doctor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  is_active: boolean;
}

export interface TimeSlot {
  start_time: string;
  end_time: string;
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
  type: 'in_person' | 'telehealth';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  fees: number;
  payment_status: string;
  cancellation_reason: string | null;
  notes: string | null;
  created_at: string;
  doctor?: Doctor;
  patient?: User;
  department?: Department;
}

export interface MedicalRecord {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id: string;
  diagnosis: string;
  treatment_plan: string;
  notes: string | null;
  attachments: unknown[];
  created_at: string;
  updated_at?: string;
  doctor?: Doctor;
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
  editor?: { full_name: string };
}

export interface Prescription {
  id: string;
  appointment_id: string;
  doctor_id: string;
  patient_id: string;
  medications: Medication[];
  notes: string | null;
  is_released: boolean;
  released_at: string | null;
  created_at: string;
  doctor?: Doctor;
}

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface BundlePackage {
  id: string;
  name: string;
  description: string;
  session_count: number;
  price: number;
  discount_pct: number;
  department_id: string;
  is_active: boolean;
  department?: Department;
}

export interface PatientBundle {
  id: string;
  patient_id: string;
  bundle_id: string;
  sessions_remaining: number;
  purchased_at: string;
  expires_at: string;
  bundle?: BundlePackage;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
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

export interface FamilyMember {
  id: string;
  patient_id: string;
  full_name: string;
  relationship: string;
  date_of_birth?: string;
  gender?: string;
  phone?: string;
  notes?: string;
  created_at: string;
}

export interface AdminStats {
  total_patients: number;
  total_doctors: number;
  appointments_today: number;
  monthly_revenue: number;
  monthly_appointments: number;
  active_bundles: number;
}

export interface AdminDashboardResponse {
  stats: AdminStats;
  recent_appointments: Appointment[];
}
