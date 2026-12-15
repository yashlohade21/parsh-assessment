-- Family members table
CREATE TABLE IF NOT EXISTS family_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  relationship TEXT NOT NULL, -- spouse, child, parent, sibling, other
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add booked_for column to appointments
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS booked_for_name TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS booked_for_relation TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS family_member_id UUID REFERENCES family_members(id);

-- RLS
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can manage own family members" ON family_members
  FOR ALL USING (patient_id = auth.uid());

CREATE POLICY "Admins can view all family members" ON family_members
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Index
CREATE INDEX IF NOT EXISTS idx_family_members_patient ON family_members(patient_id);
