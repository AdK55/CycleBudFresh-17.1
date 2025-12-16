// Supabase Edge Function: Verify Stripe Checkout Session
// Deploy: supabase functions deploy verify-checkout-session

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

    // Get session ID from query params
    const url = new URL(req.url);
    const sessionId = url.searchParams.get("session_id");

    if (!sessionId) {
      return new Response(
        JSON.stringify({ error: "Missing session_id" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Retrieve Stripe checkout session with subscription details (if subscription)
    // First retrieve without expand to check mode
    const sessionBasic = await stripe.checkout.sessions.retrieve(sessionId);
    
    // Then retrieve with expand if it's a subscription
    const session = sessionBasic.mode === 'subscription'
      ? await stripe.checkout.sessions.retrieve(sessionId, {
          expand: ['subscription']
        })
      : sessionBasic;

    // Verify payment was successful
    if (session.payment_status === "paid" && session.metadata?.userId) {
      const { userId, tier } = session.metadata;
      const isOneTime = tier === 'forever' || session.mode === 'payment';

      // Check if already processed (idempotency protection)
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("subscription_tier, stripe_subscription_id")
        .eq("user_id", userId)
        .single();

      // If already at this tier, return success without updating
      // For subscriptions, also check subscription ID exists
      if (existingProfile?.subscription_tier === tier) {
        if (isOneTime || (session.mode === "subscription" && existingProfile?.stripe_subscription_id)) {
          return new Response(
            JSON.stringify({
              subscription_tier: tier,
              stripe_customer_id: session.customer,
              stripe_subscription_id: existingProfile.stripe_subscription_id || null,
              status: "complete",
              message: "Already processed",
            }),
            { headers: { "Content-Type": "application/json" } }
          );
        }
      }

      // Prepare update data
      const updateData: any = {
        subscription_tier: tier,
        stripe_customer_id: session.customer as string,
        updated_at: new Date().toISOString(),
      };

      // Store subscription ID and metadata if this is a subscription (not one-time)
      if (session.mode === 'subscription' && session.subscription) {
        updateData.stripe_subscription_id = typeof session.subscription === 'string' 
          ? session.subscription 
          : session.subscription.id;
        
        if (typeof session.subscription !== 'string') {
          updateData.subscription_status = session.subscription.status;
          updateData.subscription_current_period_end = new Date(session.subscription.current_period_end * 1000).toISOString();
          updateData.subscription_cancel_at_period_end = session.subscription.cancel_at_period_end;
        }
      } else if (isOneTime) {
        // For one-time payments (Forever plan), clear subscription fields
        updateData.stripe_subscription_id = null;
        updateData.subscription_status = null;
        updateData.subscription_current_period_end = null;
        updateData.subscription_cancel_at_period_end = false;
      }

      // Update user profile with new subscription
      const { error: updateError } = await supabase
        .from("profiles")
        .update(updateData)
        .eq("user_id", userId);

      if (updateError) {
        console.error("Error updating profile:", updateError);
        return new Response(
          JSON.stringify({ error: "Failed to update subscription" }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }

      // Record payment transaction
      const transactionResult = await supabase
        .from("payment_transactions")
        .insert({
          user_id: userId,
          subscription_tier: tier,
          amount: session.amount_total ? session.amount_total / 100 : 0,
          currency: session.currency || 'usd',
          stripe_checkout_session_id: sessionId,
          stripe_customer_id: session.customer as string,
          stripe_subscription_id: updateData.stripe_subscription_id || null,
          status: 'completed',
          receipt_number: `REC-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      // Log audit event
      try {
        await supabase
          .from("payment_audit_logs")
          .insert({
            user_id: userId,
            action: "payment_completed",
            entity_type: "checkout_session",
            entity_id: sessionId,
            details: {
              tier,
              amount: session.amount_total ? session.amount_total / 100 : 0,
              transaction_id: transactionResult.data?.id,
            },
            created_at: new Date().toISOString(),
          });
      } catch (auditError) {
        console.error("Failed to log audit event:", auditError);
      }

      return new Response(
        JSON.stringify({
          subscription_tier: tier,
          stripe_customer_id: session.customer,
          stripe_subscription_id: updateData.stripe_subscription_id || null,
          status: "complete",
        }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        status: session.payment_status,
        message: "Payment not completed",
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error verifying checkout session:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

