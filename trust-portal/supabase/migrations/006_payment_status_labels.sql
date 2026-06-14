-- Replace payment statuses: active, pending (due), completed
-- Idempotent: skip when 001 already created the final enum.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'payment_status'
      AND e.enumlabel IN ('overdue', 'defaulted', 'cleared')
  ) THEN
    CREATE TYPE payment_status_new AS ENUM ('active', 'pending', 'completed');

    ALTER TABLE client_kyc_submissions
      ALTER COLUMN payment_status DROP DEFAULT;

    ALTER TABLE client_kyc_submissions
      ALTER COLUMN payment_status TYPE payment_status_new
      USING (
        CASE payment_status::text
          WHEN 'active' THEN 'active'::payment_status_new
          WHEN 'overdue' THEN 'pending'::payment_status_new
          WHEN 'defaulted' THEN 'pending'::payment_status_new
          WHEN 'cleared' THEN 'completed'::payment_status_new
          ELSE 'active'::payment_status_new
        END
      );

    ALTER TABLE client_kyc_submissions
      ALTER COLUMN payment_status SET DEFAULT 'active'::payment_status_new;

    DROP TYPE payment_status;
    ALTER TYPE payment_status_new RENAME TO payment_status;
  END IF;
END $$;
