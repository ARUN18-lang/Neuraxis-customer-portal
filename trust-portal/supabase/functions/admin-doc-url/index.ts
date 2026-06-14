import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function json(status, body) {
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

    const { path, download } = await req.json();
    if (!path || typeof path !== "string" || path.includes("..")) {
      return json(400, { error: "Invalid path" });
    }

    const downloadName =
      typeof download === "string" && download.trim() ? download.trim() : undefined;

    const admin = createClient(supabaseUrl, serviceKey);
    const { data, error } = await admin.storage
      .from("kyc-documents")
      .createSignedUrl(path, 300, downloadName ? { download: downloadName } : undefined);

    if (error || !data?.signedUrl) {
      return json(404, { error: "Document not found" });
    }

    return json(200, { url: data.signedUrl });
  } catch (err) {
    console.error(err);
    return json(500, { error: "Internal server error" });
  }
});
