import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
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

    const body = await req.json() as { submission_id?: unknown };
    const submissionId =
      typeof body.submission_id === "string" ? body.submission_id.trim() : "";

    if (!submissionId || !/^[0-9a-f-]{36}$/i.test(submissionId)) {
      return json(400, { error: "Invalid submission ID" });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    const { data: existing, error: fetchError } = await admin
      .from("client_kyc_submissions")
      .select(
        "id, pan_image_path, aadhar_image_path, signature_image_path, quotation_file_path"
      )
      .eq("id", submissionId)
      .single();

    if (fetchError || !existing) {
      return json(404, { error: "Submission not found" });
    }

    const filePaths = [
      existing.pan_image_path,
      existing.aadhar_image_path,
      existing.signature_image_path,
      existing.quotation_file_path,
    ].filter((path): path is string => typeof path === "string" && path.length > 0);

    if (filePaths.length) {
      const { error: storageError } = await admin.storage
        .from("kyc-documents")
        .remove(filePaths);

      if (storageError) {
        console.error("storage delete failed:", storageError);
        return json(500, { error: "Failed to delete client documents" });
      }
    }

    const { error: deleteError } = await admin
      .from("client_kyc_submissions")
      .delete()
      .eq("id", submissionId);

    if (deleteError) {
      console.error("record delete failed:", deleteError);
      return json(500, { error: "Failed to delete client profile" });
    }

    return json(200, { success: true });
  } catch (err) {
    console.error(err);
    return json(500, { error: "Internal server error" });
  }
});
