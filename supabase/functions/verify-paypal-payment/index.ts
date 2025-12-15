// Supabase Edge Function: Verify PayPal Payment
// Deploy: supabase functions deploy verify-paypal-payment
// This function verifies PayPal payments server-side using PayPal Orders API

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PayPalOrderResponse {
  id: string;
  status: string;
  purchase_units: Array<{
    amount: {
      value: string;
      currency_code: string;
    };
    payee: {
      email_address?: string;
    };
  }>;
  payer: {
    payer_id: string;
    email_address?: string;
  };
}

// Rate limit: 10 payment verifications per minute per user
const handler = async (req: Request, userId: string) => {
  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request body
    const { orderId, paymentIntentId } = await req.json();

    if (!orderId) {
      return new Response(
        JSON.stringify({ error: "Missing orderId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get PayPal credentials from environment
    const paypalClientId = Deno.env.get("PAYPAL_CLIENT_ID");
    const paypalClientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET");
    const paypalEnvironment = Deno.env.get("PAYPAL_ENVIRONMENT") || "production";

    if (!paypalClientId || !paypalClientSecret) {
      console.error("PayPal credentials not configured");
      return new Response(
        JSON.stringify({ error: "Payment system not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const paypalBaseUrl = paypalEnvironment === "sandbox"
      ? "https://api-m.sandbox.paypal.com"
      : "https://api-m.paypal.com";

    // Get PayPal access token
    const tokenResponse = await fetch(`${paypalBaseUrl}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${btoa(`${paypalClientId}:${paypalClientSecret}`)}`,
      },
      body: "grant_type=client_credentials",
    });

    if (!tokenResponse.ok) {
      console.error("Failed to get PayPal access token:", await tokenResponse.text());
      return new Response(
        JSON.stringify({ error: "Failed to authenticate with PayPal" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { access_token } = await tokenResponse.json();

    // Verify order with PayPal API
    const orderResponse = await fetch(`${paypalBaseUrl}/v2/checkout/orders/${orderId}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${access_token}`,
        "Content-Type": "application/json",
      },
    });

    if (!orderResponse.ok) {
      console.error("Failed to verify PayPal order:", await orderResponse.text());
      return new Response(
        JSON.stringify({ error: "Failed to verify payment with PayPal" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const order: PayPalOrderResponse = await orderResponse.json();

    // Verify order status is COMPLETED
    if (order.status !== "COMPLETED") {
      return new Response(
        JSON.stringify({ error: `Payment not completed. Status: ${order.status}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get payment intent from database
    let paymentIntent;
    if (paymentIntentId) {
      const { data, error } = await supabase
        .from("payment_intents")
        .select("*")
        .eq("id", paymentIntentId)
        .eq("user_id", userId)
        .single();

      if (error || !data) {
        return new Response(
          JSON.stringify({ error: "Payment intent not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      paymentIntent = data;

      // Verify amount matches
      const paidAmount = parseFloat(order.purchase_units[0].amount.value);
      if (Math.abs(paidAmount - parseFloat(paymentIntent.amount.toString())) > 0.01) {
        return new Response(
          JSON.stringify({ error: "Payment amount mismatch" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Verify currency matches
      if (order.purchase_units[0].amount.currency_code !== paymentIntent.currency) {
        return new Response(
          JSON.stringify({ error: "Payment currency mismatch" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Check if already completed
      if (paymentIntent.status === "completed") {
        return new Response(
          JSON.stringify({ 
            error: "Payment already processed",
            transaction_id: paymentIntent.id 
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      // If no payment intent, try to find by order ID
      const { data } = await supabase
        .from("payment_intents")
        .select("*")
        .eq("paypal_order_id", orderId)
        .eq("user_id", userId)
        .single();

      if (data) {
        paymentIntent = data;
      } else {
        // Create new payment intent from order
        // This handles cases where payment intent wasn't created before payment
        const amount = parseFloat(order.purchase_units[0].amount.value);
        const tier = amount === 1 ? "premium_10" : amount === 5 ? "premium_100" : null;
        
        if (!tier) {
          return new Response(
            JSON.stringify({ error: "Unable to determine subscription tier from amount" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const { data: newIntent, error: createError } = await supabase
          .from("payment_intents")
          .insert({
            user_id: userId,
            subscription_tier: tier,
            amount: amount,
            currency: order.purchase_units[0].amount.currency_code,
            paypal_order_id: orderId,
            paypal_payer_id: order.payer.payer_id,
            status: "pending",
          })
          .select()
          .single();

        if (createError || !newIntent) {
          return new Response(
            JSON.stringify({ error: "Failed to create payment intent" }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        paymentIntent = newIntent;
      }
    }

    // Update payment intent status
    const { error: updateError } = await supabase
      .from("payment_intents")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        paypal_order_id: orderId,
        paypal_payer_id: order.payer.payer_id,
      })
      .eq("id", paymentIntent.id);

    if (updateError) {
      console.error("Failed to update payment intent:", updateError);
      return new Response(
        JSON.stringify({ error: "Failed to update payment intent" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create payment transaction record
    const { data: receiptNumber } = await supabase.rpc("generate_receipt_number");
    
    const { data: transaction, error: transactionError } = await supabase
      .from("payment_transactions")
      .insert({
        user_id: userId,
        payment_intent_id: paymentIntent.id,
        subscription_tier: paymentIntent.subscription_tier,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        paypal_order_id: orderId,
        paypal_payer_id: order.payer.payer_id,
        paypal_transaction_id: order.id,
        status: "completed",
        receipt_number: receiptNumber,
        metadata: {
          payer_email: order.payer.email_address,
          payee_email: order.purchase_units[0].payee?.email_address,
        },
      })
      .select()
      .single();

    if (transactionError) {
      console.error("Failed to create transaction:", transactionError);
      // Don't fail - payment is verified, just log the error
    }

    // Update user subscription tier
    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        subscription_tier: paymentIntent.subscription_tier,
        stripe_customer_id: `paypal_${orderId}_${order.payer.payer_id}`,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    if (profileError) {
      console.error("Failed to update profile:", profileError);
      return new Response(
        JSON.stringify({ error: "Payment verified but failed to update subscription" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        subscription_tier: paymentIntent.subscription_tier,
        transaction_id: transaction?.id,
        receipt_number: transaction?.receipt_number,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error verifying PayPal payment:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(withAuthAndRateLimit(handler, { maxRequests: 10, windowMs: 60000 }));

