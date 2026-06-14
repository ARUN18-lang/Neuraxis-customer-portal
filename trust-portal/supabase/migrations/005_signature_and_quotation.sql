-- Signature (client upload) and quotation document (admin upload)

ALTER TABLE client_kyc_submissions
  ADD COLUMN IF NOT EXISTS signature_image_path TEXT,
  ADD COLUMN IF NOT EXISTS quotation_file_path TEXT;

-- Extend bucket MIME types for quotation documents (PDF, DOCX, plain text)
UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain'
]
WHERE id = 'kyc-documents';
