-- Allow PAN-only or Aadhaar-only submissions (at least one required by edge function)
-- Idempotent: fresh installs from 001 already use nullable columns.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'client_kyc_submissions'
      AND column_name = 'pan_number'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE client_kyc_submissions ALTER COLUMN pan_number DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'client_kyc_submissions'
      AND column_name = 'aadhar_last4'
  ) THEN
    ALTER TABLE client_kyc_submissions ALTER COLUMN aadhar_last4 DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'client_kyc_submissions'
      AND column_name = 'aadhar_number'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE client_kyc_submissions ALTER COLUMN aadhar_number DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'client_kyc_submissions'
      AND column_name = 'pan_image_path'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE client_kyc_submissions ALTER COLUMN pan_image_path DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'client_kyc_submissions'
      AND column_name = 'aadhar_image_path'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE client_kyc_submissions ALTER COLUMN aadhar_image_path DROP NOT NULL;
  END IF;
END $$;
