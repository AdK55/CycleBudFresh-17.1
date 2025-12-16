// Supabase Edge Function: Update Subscription (Upgrade/Downgrade)
// Deploy: supabase functions deploy update-subscription
// Allows users to upgrade or downgrade their subscription with prorated billing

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

// Map subscription tiers to Stripe Price IDs
const PRICE_IDS: Record<string, string> = {
  premium_10: Deno.env.get("STRIPE_PRICE_ID_PREMIUM_10") || "",
  premium_100: Deno.env.get("STRIPE_PRICE_ID_PREMIUM_100") || "",
};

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
    const { userId, newTier } = await req.json();

    // Validate tier
    const validTiers = ['premium_10', 'premium_100'];
    if (!newTier || !validTiers.includes(newTier)) {
      return new Response(
        JSON.stringify({ error: "Invalid subscription tier. Only premium_10 and premium_100 can be changed." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Get user's current subscription
    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id, stripe_subscription_id, subscription_tier")
      .eq("user_id", userId)
      .single();

    if (!profile?.stripe_subscription_id) {
      return new Response(
        JSON.stringify({ error: "No active subscription found. Please create a new subscription first." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Check if already on this tier
    if (profile.subscription_tier === newTier) {
      return new Response(
        JSON.stringify({ error: "Already subscribed to this tier" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Get the subscription from Stripe
    const subscription = await stripe.subscriptions.retrieve(profile.stripe_subscription_id);

    // Get the new price ID
    const newPriceId = PRICE_IDS[newTier];
    if (!newPriceId) {
      return new Response(
        JSON.stringify({ error: `Missing price ID for tier: ${newTier}` }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Update subscription with proration
    const updatedSubscription = await stripe.subscriptions.update(
      profile.stripe_subscription_id,
      {
        items: [{
          id: subscription.items.data[0].id,
          price: newPriceId,
        }],
        proration_behavior: 'always_invoice', // Create invoice immediately with proration
        metadata: {
          userId: userId,
          tier: newTier,
        },
      }
    );

    // Update user profile
    await supabase
      .from("profiles")
      .update({
        subscription_tier: newTier,
        subscription_status: updatedSubscription.status,
        subscription_current_period_end: new Date(updatedSubscription.current_period_end * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    // Log the change
    await supabase
      .from("payment_transactions")
      .insert({
        user_id: userId,
        subscription_tier: newTier,
        amount: 0, // Prorated amount handled by Stripe
        currency: 'usd',
        stripe_customer_id: profile.stripe_customer_id,
        stripe_subscription_id: updatedSubscription.id,
        status: 'completed',
        receipt_number: `CHANGE-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
        created_at: new Date().toISOString(),
        metadata: {
          type: 'subscription_change',
          from_tier: profile.subscription_tier,
          to_tier: newTier,
          proration_invoice: updatedSubscription.latest_invoice,
        },
      });

    // Log audit event
    try {
      await supabase
        .from("payment_audit_logs")
        .insert({
          user_id: userId,
          action: "subscription_changed",
          entity_type: "subscription",
          entity_id: updatedSubscription.id,
          details: {
            from_tier: profile.subscription_tier,
            to_tier: newTier,
            proration_invoice: updatedSubscription.latest_invoice,
          },
          created_at: new Date().toISOString(),
        });
    } catch (auditError) {
      console.error("Failed to log audit event:", auditError);
    }

    return new Response(
      JSON.stringify({
        message: "Subscription updated successfully",
        subscription_tier: newTier,
        subscription_id: updatedSubscription.id,
        current_period_end: new Date(updatedSubscription.current_period_end * 1000).toISOString(),
        proration_invoice: updatedSubscription.latest_invoice,
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error updating subscription:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

