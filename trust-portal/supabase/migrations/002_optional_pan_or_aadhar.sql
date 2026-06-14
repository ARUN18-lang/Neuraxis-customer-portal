-- Allow PAN-only or Aadhaar-only submissions (at least one required by edge function)

ALTER TABLE client_kyc_submissions
  ALTER COLUMN pan_number DROP NOT NULL,
  ALTER COLUMN aadhar_last4 DROP NOT NULL,
  ALTER COLUMN pan_image_path DROP NOT NULL,
  ALTER COLUMN aadhar_image_path DROP NOT NULL;
