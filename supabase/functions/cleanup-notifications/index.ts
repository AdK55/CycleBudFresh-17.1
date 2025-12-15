// Supabase Edge Function: Cleanup Old Notifications
// Deploy: supabase functions deploy cleanup-notifications
// Schedule: Run daily via Supabase Cron or external scheduler

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Call cleanup function
    const { data, error } = await supabase.rpc("cleanup_old_notifications");

    if (error) {
      console.error("Error cleaning up notifications:", error);
      return new Response(
        JSON.stringify({ error: "Failed to cleanup notifications", details: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Also cleanup old retry queue items
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const { error: retryCleanupError } = await supabase
      .from("notification_retry_queue")
      .delete()
      .lt("created_at", thirtyDaysAgo.toISOString());

    if (retryCleanupError) {
      console.error("Error cleaning up retry queue:", retryCleanupError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Notifications cleaned up successfully",
        cleaned_at: new Date().toISOString(),
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in cleanup function:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

