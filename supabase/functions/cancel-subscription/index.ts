// Supabase Edge Function: Cancel Stripe Subscription
// Deploy: supabase functions deploy cancel-subscription

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Validate required environment variables
const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!stripeSecretKey) {
  throw new Error("STRIPE_SECRET_KEY is not set");
}
if (!supabaseUrl) {
  throw new Error("SUPABASE_URL is not set");
}
if (!supabaseServiceKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
}

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2023-10-16",
});

serve(async (req) => {
  try {
    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user token
    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const { userId, immediate = false } = await req.json();

    // Get user's subscription info
    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id, stripe_subscription_id")
      .eq("user_id", userId)
      .single();

    if (!profile?.stripe_customer_id && !profile?.stripe_subscription_id) {
      return new Response(
        JSON.stringify({ error: "No active subscription found" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    let subscriptionId = profile.stripe_subscription_id;

    // If no subscription ID stored, find it from Stripe
    if (!subscriptionId) {
      const subscriptions = await stripe.subscriptions.list({
        customer: profile.stripe_customer_id,
        status: "active",
        limit: 1,
      });

      if (subscriptions.data.length === 0) {
        return new Response(
          JSON.stringify({ error: "No active subscription found" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      subscriptionId = subscriptions.data[0].id;
    }

    let subscription;
    let message;

    if (immediate) {
      // Cancel immediately
      subscription = await stripe.subscriptions.cancel(subscriptionId);
      message = "Subscription canceled immediately. Access will end now.";
      
      // Update profile immediately
      await supabase
        .from("profiles")
        .update({
          subscription_tier: "free",
          subscription_status: "canceled",
          stripe_subscription_id: null,
          subscription_current_period_end: null,
          subscription_cancel_at_period_end: false,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);
    } else {
      // Cancel at period end (default behavior)
      subscription = await stripe.subscriptions.update(subscriptionId, {
        cancel_at_period_end: true,
      });
      message = "Subscription will be canceled at the end of the billing period. You'll continue to have access until then.";
      
      // Update profile to reflect cancellation scheduled
      await supabase
        .from("profiles")
        .update({
          subscription_cancel_at_period_end: true,
          subscription_status: subscription.status,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);

      // Log audit event
      try {
        await supabase
          .from("payment_audit_logs")
          .insert({
            user_id: userId,
            action: "subscription_cancelled",
            entity_type: "subscription",
            entity_id: subscriptionId,
            details: {
              immediate: false,
              cancel_at_period_end: true,
              current_period_end: subscription.current_period_end,
            },
            created_at: new Date().toISOString(),
          });
      } catch (auditError) {
        console.error("Failed to log audit event:", auditError);
      }
    } else {
      // Log audit event for immediate cancellation
      try {
        await supabase
          .from("payment_audit_logs")
          .insert({
            user_id: userId,
            action: "subscription_cancelled",
            entity_type: "subscription",
            entity_id: subscriptionId,
            details: {
              immediate: true,
            },
            created_at: new Date().toISOString(),
          });
      } catch (auditError) {
        console.error("Failed to log audit event:", auditError);
      }
    }

    return new Response(
      JSON.stringify({
        message,
        cancel_at: subscription.cancel_at ? new Date(subscription.cancel_at * 1000).toISOString() : null,
        cancel_at_period_end: subscription.cancel_at_period_end,
        current_period_end: subscription.current_period_end ? new Date(subscription.current_period_end * 1000).toISOString() : null,
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error canceling subscription:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

