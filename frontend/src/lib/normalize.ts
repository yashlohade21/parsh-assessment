/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Normalize API response data to flatten nested joins from Supabase.
 */

export function normalizeDoctor<T = any>(doc: any): T {
  if (!doc) return null as T
  return {
    ...doc,
    full_name: doc.profiles?.full_name || doc.full_name || '',
    avatar_url: doc.profiles?.avatar_url || doc.avatar_url || null,
    department: doc.departments || doc.department || null,
  }
}

export function normalizeDoctors<T = any>(docs: any[]): T[] {
  if (!docs) return []
  return docs.map(normalizeDoctor)
}

export function normalizeAppointment<T = any>(apt: any): T {
  if (!apt) return apt
  const rawDoctor = apt.doctors || apt.doctor || null
  const doctor = rawDoctor ? normalizeDoctor(rawDoctor) : null
  const patient = apt.patient_profiles || apt.patient || null
  const department = apt.departments || apt.department || null
  return { ...apt, doctor, patient, department }
}

export function normalizeAppointments<T = any>(apts: any[]): T[] {
  if (!apts) return []
  return apts.map(normalizeAppointment)
}

export function normalizeMedicalRecord<T = any>(record: any): T {
  if (!record) return record
  const rawDoctor = record.doctors || record.doctor || null
  return {
    ...record,
    doctor: rawDoctor ? normalizeDoctor(rawDoctor) : null,
    patient: record.patient_profiles || record.patient || null,
  }
}

export function normalizeMedicalRecords<T = any>(records: any[]): T[] {
  if (!records) return []
  return records.map(normalizeMedicalRecord)
}

export function normalizePrescription<T = any>(rx: any): T {
  if (!rx) return rx
  const rawDoctor = rx.doctors || rx.doctor || null
  return {
    ...rx,
    doctor: rawDoctor ? normalizeDoctor(rawDoctor) : null,
    patient: rx.patient_profiles || rx.patient || null,
  }
}

export function normalizePrescriptions<T = any>(rxs: any[]): T[] {
  if (!rxs) return []
  return rxs.map(normalizePrescription)
}
