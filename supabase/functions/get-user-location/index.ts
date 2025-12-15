// Supabase Edge Function: Get User Location from IP
// Uses IP geolocation service to get user's location

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    // Get IP address from request
    const ipAddress = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
                     req.headers.get("x-real-ip") ||
                     "unknown";

    if (ipAddress === "unknown" || ipAddress === "127.0.0.1") {
      return new Response(
        JSON.stringify({
          country: null,
          city: null,
          region: null,
          timezone: null,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use free IP geolocation service (ipapi.co)
    // For production, consider using a paid service like MaxMind GeoIP2
    try {
      const geoResponse = await fetch(`https://ipapi.co/${ipAddress}/json/`);
      if (geoResponse.ok) {
        const geoData = await geoResponse.json();
        
        return new Response(
          JSON.stringify({
            country: geoData.country_name || null,
            country_code: geoData.country_code || null,
            city: geoData.city || null,
            region: geoData.region || null,
            timezone: geoData.timezone || null,
            latitude: geoData.latitude || null,
            longitude: geoData.longitude || null,
            isp: geoData.org || null,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } catch (geoError) {
      console.error("Error fetching geolocation:", geoError);
    }

    // Fallback: return minimal data
    return new Response(
      JSON.stringify({
        country: null,
        city: null,
        region: null,
        timezone: null,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error getting location:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

