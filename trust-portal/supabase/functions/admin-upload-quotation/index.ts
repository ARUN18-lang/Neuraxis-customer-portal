import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function extForMime(mime: string) {
  if (mime === "application/pdf") return "pdf";
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return "docx";
  }
  if (mime === "text/plain") return "txt";
  return "bin";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json(401, { error: "Unauthorized" });

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      return json(500, { error: "Server not configured" });
    }

    const userClient = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) {
      return json(401, { error: "Unauthorized" });
    }

    const form = await req.formData();
    const submissionId = form.get("submission_id")?.toString().trim() || "";
    const quotationFile = form.get("quotation_file");

    if (!submissionId || !/^[0-9a-f-]{36}$/i.test(submissionId)) {
      return json(400, { error: "Invalid submission ID" });
    }

    if (!(quotationFile instanceof File)) {
      return json(400, { error: "Quotation file is required" });
    }

    if (!ALLOWED_TYPES.includes(quotationFile.type)) {
      return json(400, { error: "Use PDF, DOCX, or plain text only" });
    }

    if (quotationFile.size > MAX_FILE_SIZE) {
      return json(400, { error: "File must be under 5 MB" });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    const { data: existing, error: fetchError } = await admin
      .from("client_kyc_submissions")
      .select("id, quotation_file_path")
      .eq("id", submissionId)
      .single();

    if (fetchError || !existing) {
      return json(404, { error: "Submission not found" });
    }

    const path = `${submissionId}/quotation.${extForMime(quotationFile.type)}`;
    const { error: uploadError } = await admin.storage
      .from("kyc-documents")
      .upload(path, quotationFile, {
        contentType: quotationFile.type,
        upsert: true,
      });

    if (uploadError) {
      return json(500, { error: "Failed to upload quotation document" });
    }

    const { error: updateError } = await admin
      .from("client_kyc_submissions")
      .update({ quotation_file_path: path })
      .eq("id", submissionId);

    if (updateError) {
      await admin.storage.from("kyc-documents").remove([path]);
      return json(500, { error: "Failed to save quotation reference" });
    }

    if (
      existing.quotation_file_path &&
      existing.quotation_file_path !== path
    ) {
      await admin.storage
        .from("kyc-documents")
        .remove([existing.quotation_file_path]);
    }

    return json(200, { success: true, path });
  } catch (err) {
    console.error(err);
    return json(500, { error: "Internal server error" });
  }
});
