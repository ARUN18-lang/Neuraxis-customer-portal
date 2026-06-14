import { edgeFunctionUrl, supabase, supabaseConfigured } from "./supabase";
import { compressFileIfNeeded } from "./compressImage";
import { normalizePan, normalizePhone, normalizeAadhar } from "./validation";

export const submitEnabled = supabaseConfigured;

export async function submitKyc(form, turnstileToken) {
  if (!submitEnabled || !edgeFunctionUrl) {
    throw new Error("portal-not-configured");
  }

  const body = new FormData();
  body.append("full_name", form.fullName.trim());
  body.append("phone", normalizePhone(form.phone));
  body.append("email", form.email.trim());
  body.append("address_line", form.addressLine.trim());
  body.append("city", form.city.trim());
  body.append("state", form.state.trim());
  body.append("pincode", form.pincode.trim());
  if (form.panNumber.trim()) body.append("pan_number", normalizePan(form.panNumber));
  if (form.aadharNumber.trim()) {
    body.append("aadhar_number", normalizeAadhar(form.aadharNumber));
  }
  body.append("project_name", form.projectName.trim());
  if (form.quotedAmount) body.append("quoted_amount", form.quotedAmount);
  body.append("consent", "true");
  if (turnstileToken) body.append("turnstile_token", turnstileToken);
  if (form.panFile) {
    body.append("pan_file", await compressFileIfNeeded(form.panFile));
  }
  if (form.aadharFile) {
    body.append("aadhar_file", await compressFileIfNeeded(form.aadharFile));
  }
  if (form.signatureFile) {
    body.append("signature_file", await compressFileIfNeeded(form.signatureFile));
  }

  const res = await fetch(`${edgeFunctionUrl}/submit-kyc`, {
    method: "POST",
    body,
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "submit-failed");
  }
  return data;
}

export async function getSignedDocUrl(path, downloadName) {
  if (!edgeFunctionUrl || !supabase) throw new Error("portal-not-configured");

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) throw new Error("not-authenticated");

  const payload = { path };
  if (downloadName) payload.download = downloadName;

  const res = await fetch(`${edgeFunctionUrl}/admin-doc-url`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "url-failed");
  return data.url;
}

export async function uploadQuotation(submissionId, file) {
  if (!edgeFunctionUrl || !supabase) throw new Error("portal-not-configured");

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) throw new Error("not-authenticated");

  const body = new FormData();
  body.append("submission_id", submissionId);
  body.append("quotation_file", file);

  const res = await fetch(`${edgeFunctionUrl}/admin-upload-quotation`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "upload-failed");
  return data;
}

export async function deleteClientSubmission(submissionId) {
  if (!edgeFunctionUrl || !supabase) throw new Error("portal-not-configured");

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) throw new Error("not-authenticated");

  const res = await fetch(`${edgeFunctionUrl}/admin-delete-submission`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ submission_id: submissionId }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "delete-failed");
  return data;
}

export async function updatePaymentStatus(id, paymentStatus, notes) {
  if (!supabase) throw new Error("portal-not-configured");

  const payload = { payment_status: paymentStatus };
  if (notes !== undefined) payload.notes = notes;

  const { error } = await supabase
    .from("client_kyc_submissions")
    .update(payload)
    .eq("id", id);

  if (error) throw error;
}
