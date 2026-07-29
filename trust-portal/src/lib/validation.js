const PHONE_REGEX = /^[6-9]\d{9}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export function normalizePhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits.slice(0, 10);
}

export function validatePersonal({ fullName, phone, email }) {
  const errors = {};
  if (!fullName?.trim()) errors.fullName = "Full name is required";
  const normalized = normalizePhone(phone || "");
  if (!PHONE_REGEX.test(normalized)) {
    errors.phone = "Enter a valid 10-digit mobile number";
  }
  if (!email?.trim()) {
    errors.email = "Email is required";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }
  return errors;
}

export function validateAddress({ addressLine, city, state, pincode }) {
  const errors = {};
  if (!addressLine?.trim()) errors.addressLine = "Address is required";
  if (!city?.trim()) errors.city = "City is required";
  if (!state?.trim()) errors.state = "State is required";
  if (!PINCODE_REGEX.test((pincode || "").trim())) {
    errors.pincode = "Enter a valid 6-digit pincode";
  }
  return errors;
}

export function validateDocuments({ signatureFile }) {
  const errors = {};

  const validateFile = (file, key) => {
    if (!file) return;
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      errors[key] = "Use JPEG, PNG, WebP, or PDF only";
    } else if (file.size > MAX_FILE_SIZE) {
      errors[key] = "File must be under 5 MB";
    }
  };

  if (!signatureFile) {
    errors.signatureFile = "Signature upload is required";
  } else {
    validateFile(signatureFile, "signatureFile");
  }

  return errors;
}

export const QUOTATION_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

export function validateQuotationFile(file) {
  const errors = {};
  if (!file) {
    errors.quotationFile = "Select a quotation document";
    return errors;
  }
  if (!QUOTATION_MIME_TYPES.includes(file.type)) {
    errors.quotationFile = "Use PDF, DOCX, or plain text only";
  } else if (file.size > MAX_FILE_SIZE) {
    errors.quotationFile = "File must be under 5 MB";
  }
  return errors;
}

export function validateConsent({ consent, projectName }) {
  const errors = {};
  if (!projectName?.trim()) errors.projectName = "Project or engagement name is required";
  if (!consent) errors.consent = "You must accept the consent terms";
  return errors;
}

export const EMPTY_FORM = {
  fullName: "",
  phone: "",
  email: "",
  addressLine: "",
  city: "",
  state: "",
  pincode: "",
  projectName: "",
  quotedAmount: "",
  signatureFile: null,
  consent: false,
};
