/**
 * Normalize API response data to flatten nested joins from Supabase.
 *
 * The backend returns doctors with nested `profiles` and `departments` objects,
 * but the frontend types expect `full_name`, `avatar_url`, and `department`
 * at the top level of the Doctor object.
 */

export function normalizeDoctor(doc: any): any {
  return {
    ...doc,
    full_name: doc.profiles?.full_name || doc.full_name || '',
    avatar_url: doc.profiles?.avatar_url || doc.avatar_url || null,
    department: doc.departments || doc.department || null,
  }
}

export function normalizeDoctors(docs: any[]): any[] {
  return docs.map(normalizeDoctor)
}

export function normalizeAppointment(apt: any): any {
  const rawDoctor = apt.doctor || apt.doctors || null
  return {
    ...apt,
    doctor: rawDoctor
      ? normalizeDoctor(rawDoctor)
      : null,
    patient: apt.patient || apt.patient_profiles || null,
    department: apt.department || apt.departments || null,
  }
}

export function normalizeAppointments(apts: any[]): any[] {
  return apts.map(normalizeAppointment)
}
