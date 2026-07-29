import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
const PHONE_REGEX = /^[6-9]\d{9}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function extForMime(mime) {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "application/pdf") return "pdf";
  return "bin";
}

async function verifyTurnstile(token, ip) {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) return true;

  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);

  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body: form }
  );
  const data = await res.json();
  return data.success === true;
}

async function checkRateLimit(supabase, ip) {
  const since = new Date(Date.now() - RATE_WINDOW_MS).toISOString();
  const { count, error } = await supabase
    .from("submission_rate_limits")
    .select("*", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("submitted_at", since);

  if (error) throw error;
  return (count ?? 0) < RATE_LIMIT;
}

async function recordRateLimit(supabase, ip) {
  await supabase.from("submission_rate_limits").insert({ ip });
}

function validateFileIfPresent(file, label) {
  if (!file || !(file instanceof File)) return null;
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `${label}: use JPEG, PNG, WebP, or PDF only`;
  }
  if (file.size > MAX_FILE_SIZE) return `${label} must be under 5 MB`;
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      return json(500, { error: "Server not configured" });
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const form = await req.formData();

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      "unknown";

    const fullName = form.get("full_name")?.toString().trim() || "";
    const phoneRaw = form.get("phone")?.toString().trim() || "";
    const phoneDigits = phoneRaw.replace(/\D/g, "");
    const phone =
      phoneDigits.length === 12 && phoneDigits.startsWith("91")
        ? phoneDigits.slice(2)
        : phoneDigits.length === 10
          ? phoneDigits
          : phoneRaw;
    const email = form.get("email")?.toString().trim() || "";
    const addressLine = form.get("address_line")?.toString().trim() || "";
    const city = form.get("city")?.toString().trim() || "";
    const state = form.get("state")?.toString().trim() || "";
    const pincode = form.get("pincode")?.toString().trim() || "";
    const projectName = form.get("project_name")?.toString().trim() || "";
    const quotedAmountRaw = form.get("quoted_amount")?.toString().trim();
    const consent = form.get("consent")?.toString();
    const signatureFile = form.get("signature_file");

    const errors: string[] = [];
    if (!fullName) errors.push("Full name is required");
    if (!PHONE_REGEX.test(phone)) errors.push("Invalid phone number (10 digits required)");
    if (!email) {
      errors.push("Email is required");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push("Invalid email");
    }
    if (!addressLine) errors.push("Address is required");
    if (!city) errors.push("City is required");
    if (!state) errors.push("State is required");
    if (!PINCODE_REGEX.test(pincode)) errors.push("Invalid pincode");
    if (!projectName) errors.push("Project name is required");
    if (consent !== "true") errors.push("Consent is required");

    const hasSignatureFile = signatureFile instanceof File;
    if (!hasSignatureFile) {
      errors.push("Signature document is required");
    } else {
      const sigErr = validateFileIfPresent(signatureFile, "Signature");
      if (sigErr) errors.push(sigErr);
    }

    if (errors.length) return json(400, { error: errors.join("; ") });

    const turnstileToken = form.get("turnstile_token")?.toString() || "";
    const [allowed, turnstileOk] = await Promise.all([
      checkRateLimit(supabase, clientIp),
      verifyTurnstile(turnstileToken, clientIp),
    ]);

    if (!allowed) {
      return json(429, { error: "Too many submissions. Try again later." });
    }
    if (!turnstileOk) {
      return json(403, { error: "Bot verification failed" });
    }

    const submissionId = crypto.randomUUID();

    let signaturePath: string | null = null;
    try {
      const path = `${submissionId}/signature.${extForMime(signatureFile.type)}`;
      const { error } = await supabase.storage
        .from("kyc-documents")
        .upload(path, signatureFile, {
          contentType: signatureFile.type,
          upsert: false,
        });
      if (error) throw new Error("signature-upload");
      signaturePath = path;
    } catch {
      return json(500, { error: "Failed to upload signature document" });
    }

    const quotedAmount = quotedAmountRaw ? Number(quotedAmountRaw) : null;
    const { error: insertError } = await supabase
      .from("client_kyc_submissions")
      .insert({
        id: submissionId,
        full_name: fullName,
        phone,
        email,
        address_line: addressLine,
        city,
        state,
        pincode,
        pan_number: null,
        aadhar_number: null,
        project_name: projectName,
        quoted_amount: Number.isFinite(quotedAmount) ? quotedAmount : null,
        pan_image_path: null,
        aadhar_image_path: null,
        signature_image_path: signaturePath,
        consent_at: new Date().toISOString(),
        consent_ip: clientIp,
      });

    if (insertError) {
      console.error("insert failed:", insertError);
      if (signaturePath) {
        await supabase.storage.from("kyc-documents").remove([signaturePath]);
      }
      return json(500, { error: "Failed to save submission" });
    }

    const rateLimitTask = recordRateLimit(supabase, clientIp);
    const edgeRuntime = (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
    if (edgeRuntime?.waitUntil) {
      edgeRuntime.waitUntil(rateLimitTask);
    } else {
      await rateLimitTask;
    }

    return json(200, { success: true, id: submissionId });
  } catch (err) {
    console.error(err);
    return json(500, { error: "Internal server error" });
  }
});
