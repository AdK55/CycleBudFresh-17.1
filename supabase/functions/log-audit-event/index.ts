// Supabase Edge Function: Log Audit Event
// Deploy: supabase functions deploy log-audit-event
// Logs payment-related actions to the audit trail

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Validate required environment variables
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl) {
  throw new Error("SUPABASE_URL is not set");
}
if (!supabaseServiceKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
}

serve(async (req) => {
  try {
    // Initialize Supabase client with service role
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request body
    const {
      userId,
      action,
      entityType,
      entityId,
      details,
      ipAddress,
      userAgent,
    } = await req.json();

    // Validate required fields
    if (!action || !entityType) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: action, entityType" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Insert audit log
    const { data, error } = await supabase
      .from("payment_audit_logs")
      .insert({
        user_id: userId || null,
        action,
        entity_type: entityType,
        entity_id: entityId || null,
        details: details || {},
        ip_address: ipAddress || null,
        user_agent: userAgent || null,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("Error logging audit event:", error);
      return new Response(
        JSON.stringify({ error: "Failed to log audit event" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, logId: data.id }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in log-audit-event:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

