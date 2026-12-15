/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

/**
 * Normalize API response data to flatten nested joins from Supabase.
 *
 * Supabase PostgREST returns FK joins using TABLE names as keys:
 *   - doctors:doctor_id  -> { id, specialization, profiles: { full_name, avatar_url } }
 *   - departments:department_id -> { id, name, slug }
 *   - patient_profiles:patient_id -> { full_name, phone, avatar_url }
 *
 * The frontend expects flattened structures:
 *   - doctor: { full_name, specialization, title, ... }
 *   - department: { name, ... }
 *   - patient: { full_name, ... }
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

export function normalizeDoctor(doc: Record<string, any>): Record<string, any> {
  if (!doc) return null as any
  return {
    ...doc,
    full_name: doc.profiles?.full_name || doc.full_name || '',
    avatar_url: doc.profiles?.avatar_url || doc.avatar_url || null,
    department: doc.departments || doc.department || null,
  }
}

export function normalizeDoctors(docs: Record<string, any>[]): Record<string, any>[] {
  if (!docs) return []
  return docs.map(normalizeDoctor)
}

export function normalizeAppointment(apt: Record<string, any>): Record<string, any> {
  if (!apt) return apt

  // Handle doctor: Supabase returns as `doctors` (FK join key)
  const rawDoctor = apt.doctors || apt.doctor || null
  const doctor = rawDoctor ? normalizeDoctor(rawDoctor) : null

  // Handle patient: Supabase returns as `patient_profiles` (FK join key)
  const patient = apt.patient_profiles || apt.patient || null

  // Handle department: Supabase returns as `departments` (FK join key)
  const department = apt.departments || apt.department || null

  return {
    ...apt,
    doctor,
    patient,
    department,
  }
}

export function normalizeAppointments(apts: Record<string, any>[]): Record<string, any>[] {
  if (!apts) return []
  return apts.map(normalizeAppointment)
}

/**
 * Normalize a medical record from Supabase response.
 * Backend returns: doctors:doctor_id ( id, profiles:user_id ( full_name ) )
 */
export function normalizeMedicalRecord(record: Record<string, any>): Record<string, any> {
  if (!record) return record
  const rawDoctor = record.doctors || record.doctor || null
  return {
    ...record,
    doctor: rawDoctor ? normalizeDoctor(rawDoctor) : null,
    patient: record.patient_profiles || record.patient || null,
  }
}

export function normalizeMedicalRecords(records: Record<string, any>[]): Record<string, any>[] {
  if (!records) return []
  return records.map(normalizeMedicalRecord)
}

/**
 * Normalize a prescription from Supabase response.
 * Backend returns: doctors:doctor_id ( id, specialization, profiles:user_id ( full_name ) )
 */
export function normalizePrescription(rx: Record<string, any>): Record<string, any> {
  if (!rx) return rx
  const rawDoctor = rx.doctors || rx.doctor || null
  return {
    ...rx,
    doctor: rawDoctor ? normalizeDoctor(rawDoctor) : null,
    patient: rx.patient_profiles || rx.patient || null,
  }
}

export function normalizePrescriptions(rxs: Record<string, any>[]): Record<string, any>[] {
  if (!rxs) return []
  return rxs.map(normalizePrescription)
}
