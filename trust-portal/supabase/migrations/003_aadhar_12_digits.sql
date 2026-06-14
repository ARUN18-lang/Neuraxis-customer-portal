-- Rename Aadhaar column to store full 12-digit number

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'client_kyc_submissions' AND column_name = 'aadhar_last4'
  ) THEN
    ALTER TABLE client_kyc_submissions RENAME COLUMN aadhar_last4 TO aadhar_number;
  END IF;
END $$;
