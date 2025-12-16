// Supabase Edge Function: Create Stripe Checkout Session
// Deploy: supabase functions deploy create-checkout-session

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
// Get these from your Stripe Dashboard > Products
const PRICE_IDS: Record<string, string> = {
  premium_10: Deno.env.get("STRIPE_PRICE_ID_PREMIUM_10") || "",
  premium_30: Deno.env.get("STRIPE_PRICE_ID_PREMIUM_30") || "",
  // Forever is a one-time payment, handled separately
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
    const { tier, userId, successUrl, cancelUrl } = await req.json();

    // Validate tier
    const validTiers = ['premium_10', 'premium_30', 'forever'];
    if (!tier || !validTiers.includes(tier)) {
      return new Response(
        JSON.stringify({ error: "Invalid subscription tier" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // For subscription tiers, require price ID
    if (tier !== 'forever' && !PRICE_IDS[tier]) {
      return new Response(
        JSON.stringify({ error: `Missing price ID for tier: ${tier}` }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Get user email from Supabase
    const { data: profile } = await supabase
      .from("profiles")
      .select("email, stripe_customer_id")
      .eq("user_id", userId)
      .single();

    // Create or retrieve Stripe customer
    let customerId = profile?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email || profile?.email,
        metadata: {
          userId: userId,
        },
      });
      customerId = customer.id;

      // Save customer ID to profile
      await supabase
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("user_id", userId);
    }

    // Determine if this is a one-time payment or subscription
    const isOneTime = tier === 'forever';
    
    // Create Stripe Checkout Session with all payment methods enabled
    // Stripe automatically shows Google Pay, Apple Pay, Link, etc. based on availability
    const sessionConfig: any = {
      customer: customerId,
      payment_method_types: ["card", "link"], // Link enables one-click payments
      mode: isOneTime ? "payment" : "subscription",
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId: userId,
        tier: tier,
      },
      // Allow promotion codes
      allow_promotion_codes: true,
      // Enable automatic payment methods (Google Pay, Apple Pay, etc.)
      // Stripe automatically detects and shows available payment methods
      payment_method_options: {
        card: {
          request_three_d_secure: "automatic", // Enable 3D Secure for better security
        },
      },
      // Enable automatic tax calculation if configured
      automatic_tax: {
        enabled: false, // Set to true if you have Stripe Tax configured
      },
      // Collect billing address for better fraud prevention
      billing_address_collection: "auto",
      // Enable customer portal for subscription management
      customer_update: {
        address: "auto",
        name: "auto",
      },
    };

    // Set line items based on payment type
    if (isOneTime) {
      // One-time payment: $69 for Forever plan
      sessionConfig.line_items = [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Forever Plan - Buy the App",
              description: "One-time payment for lifetime access (Up to 10 people)",
            },
            unit_amount: 6900, // $69.00 in cents
          },
          quantity: 1,
        },
      ];
    } else {
      // Subscription payment
      sessionConfig.line_items = [
        {
          price: PRICE_IDS[tier],
          quantity: 1,
        },
      ];
      sessionConfig.subscription_data = {
        metadata: {
          userId: userId,
          tier: tier,
        },
      };
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    // Validate session URL
    if (!session.url) {
      console.error("Stripe session created but no URL returned:", session);
      return new Response(
        JSON.stringify({ error: "Stripe session created but no checkout URL returned" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    // Validate URL is from Stripe
    if (!session.url.includes('checkout.stripe.com')) {
      console.error("Invalid Stripe checkout URL:", session.url);
      return new Response(
        JSON.stringify({ error: `Invalid checkout URL: ${session.url}` }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    console.log("Checkout session created successfully:", {
      sessionId: session.id,
      url: session.url,
      mode: session.mode,
      tier,
    });

    // Log audit event
    try {
      await supabase
        .from("payment_audit_logs")
        .insert({
          user_id: userId,
          action: "payment_created",
          entity_type: "checkout_session",
          entity_id: session.id,
          details: {
            tier,
            mode: isOneTime ? "payment" : "subscription",
            amount: isOneTime ? 69 : (tier === "premium_10" ? 1 : 5),
          },
          created_at: new Date().toISOString(),
        });
    } catch (auditError) {
      console.error("Failed to log audit event:", auditError);
      // Don't fail the request if audit logging fails
    }

    return new Response(
      JSON.stringify({
        url: session.url,
        sessionId: session.id,
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error creating checkout session:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

