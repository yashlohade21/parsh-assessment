-- Medical Record Versioning: tracks every edit to a medical record
-- so doctors and admins can audit the full change history.

CREATE TABLE IF NOT EXISTS public.medical_record_versions (
  id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  record_id       uuid NOT NULL REFERENCES public.medical_records(id) ON DELETE CASCADE,
  diagnosis       text,
  treatment_plan  text,
  notes           text,
  changed_by      uuid NOT NULL REFERENCES public.profiles(id),
  version_number  integer NOT NULL DEFAULT 1,
  created_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_record_versions_record_id ON public.medical_record_versions(record_id);
CREATE INDEX idx_record_versions_changed_by ON public.medical_record_versions(changed_by);

-- Add updated_at column to medical_records if it does not exist
ALTER TABLE public.medical_records ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Row Level Security
ALTER TABLE public.medical_record_versions ENABLE ROW LEVEL SECURITY;

-- Doctors can view versions of records they authored
CREATE POLICY "Doctors view own record versions"
  ON public.medical_record_versions FOR SELECT
  USING (
    changed_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.medical_records mr
        JOIN public.doctors d ON d.id = mr.doctor_id
      WHERE mr.id = medical_record_versions.record_id
        AND d.user_id = auth.uid()
    )
  );

-- Patients can view versions of their own records
CREATE POLICY "Patients view own record versions"
  ON public.medical_record_versions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.medical_records mr
      WHERE mr.id = medical_record_versions.record_id
        AND mr.patient_id = auth.uid()
    )
  );

-- Admins have full access
CREATE POLICY "Admins full access on record versions"
  ON public.medical_record_versions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Doctors can insert version snapshots
CREATE POLICY "Doctors insert record versions"
  ON public.medical_record_versions FOR INSERT
  WITH CHECK (changed_by = auth.uid());

-- Doctors can update their own medical records (needed for the edit flow)
CREATE POLICY "Doctors update own medical_records"
  ON public.medical_records FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.doctors d
      WHERE d.id = medical_records.doctor_id
        AND d.user_id = auth.uid()
    )
  );
