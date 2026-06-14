-- Neuraxis Trust Portal — KYC schema, RLS, and storage

CREATE TYPE payment_status AS ENUM ('active', 'overdue', 'defaulted', 'cleared');

CREATE TABLE client_kyc_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address_line TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  pan_number TEXT,
  aadhar_number TEXT,
  project_name TEXT NOT NULL,
  quoted_amount NUMERIC,
  payment_status payment_status NOT NULL DEFAULT 'active',
  notes TEXT,
  pan_image_path TEXT,
  aadhar_image_path TEXT,
  consent_at TIMESTAMPTZ NOT NULL,
  consent_ip TEXT
);

CREATE INDEX idx_client_kyc_phone ON client_kyc_submissions (phone);
CREATE INDEX idx_client_kyc_full_name ON client_kyc_submissions (full_name);
CREATE INDEX idx_client_kyc_payment_status ON client_kyc_submissions (payment_status);
CREATE INDEX idx_client_kyc_created_at ON client_kyc_submissions (created_at DESC);

-- Rate limiting log (used by submit-kyc edge function)
CREATE TABLE submission_rate_limits (
  id BIGSERIAL PRIMARY KEY,
  ip TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_rate_limits_ip_time ON submission_rate_limits (ip, submitted_at DESC);

ALTER TABLE client_kyc_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_rate_limits ENABLE ROW LEVEL SECURITY;

-- No direct anon access to submissions (all inserts via service-role edge function)
-- Authenticated admin users can read and update
CREATE POLICY "admin_select_kyc"
  ON client_kyc_submissions
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "admin_update_kyc"
  ON client_kyc_submissions
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Private storage bucket for ID documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'kyc-documents',
  'kyc-documents',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Storage: authenticated admins can read objects (signed URLs also via edge function)
CREATE POLICY "admin_read_kyc_docs"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'kyc-documents');
