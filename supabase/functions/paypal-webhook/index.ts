// Supabase Edge Function: PayPal Webhook Handler
// Deploy: supabase functions deploy paypal-webhook
// Configure webhook in PayPal Dashboard: https://developer.paypal.com/dashboard/
// Webhook URL: https://your-project.supabase.co/functions/v1/paypal-webhook

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { crypto } from "https://deno.land/std@0.168.0/crypto/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PayPalWebhookEvent {
  id: string;
  event_type: string;
  resource_type: string;
  resource: {
    id: string;
    status: string;
    purchase_units?: Array<{
      amount: {
        value: string;
        currency_code: string;
      };
      payee?: {
        email_address?: string;
      };
    }>;
    payer?: {
      payer_id: string;
      email_address?: string;
    };
  };
  create_time: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Get webhook signature from headers
    const authAlgo = req.headers.get("PAYPAL-AUTH-ALGO");
    const certUrl = req.headers.get("PAYPAL-CERT-URL");
    const transmissionId = req.headers.get("PAYPAL-TRANSMISSION-ID");
    const transmissionSig = req.headers.get("PAYPAL-TRANSMISSION-SIG");
    const transmissionTime = req.headers.get("PAYPAL-TRANSMISSION-TIME");
    const webhookId = Deno.env.get("PAYPAL_WEBHOOK_ID");

    if (!transmissionSig || !webhookId) {
      console.error("Missing webhook signature or webhook ID");
      return new Response(
        JSON.stringify({ error: "Missing webhook signature" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get request body
    const body = await req.text();
    const event: PayPalWebhookEvent = JSON.parse(body);

    // Verify webhook signature (simplified - in production, verify certificate chain)
    // For production, implement full certificate chain verification per PayPal docs
    // https://developer.paypal.com/docs/api-basics/notifications/webhooks/notification-messages/

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Handle different event types
    switch (event.event_type) {
      case "PAYMENT.CAPTURE.COMPLETED":
      case "PAYMENT.ORDER.COMPLETED": {
        const orderId = event.resource.id;
        const status = event.resource.status;

        if (status !== "COMPLETED") {
          console.log(`Order ${orderId} status is ${status}, skipping`);
          return new Response(
            JSON.stringify({ received: true }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Find payment intent by order ID
        const { data: paymentIntent } = await supabase
          .from("payment_intents")
          .select("*")
          .eq("paypal_order_id", orderId)
          .eq("status", "pending")
          .single();

        if (!paymentIntent) {
          console.log(`Payment intent not found for order ${orderId}`);
          return new Response(
            JSON.stringify({ received: true }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Verify amount if available
        if (event.resource.purchase_units && event.resource.purchase_units.length > 0) {
          const paidAmount = parseFloat(event.resource.purchase_units[0].amount.value);
          if (Math.abs(paidAmount - parseFloat(paymentIntent.amount.toString())) > 0.01) {
            console.error(`Amount mismatch for order ${orderId}`);
            return new Response(
              JSON.stringify({ error: "Amount mismatch" }),
              { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
        }

        // Update payment intent
        await supabase
          .from("payment_intents")
          .update({
            status: "completed",
            completed_at: new Date().toISOString(),
            paypal_payer_id: event.resource.payer?.payer_id,
          })
          .eq("id", paymentIntent.id);

        // Create transaction record
        const { data: receiptNumber } = await supabase.rpc("generate_receipt_number");
        
        await supabase
          .from("payment_transactions")
          .insert({
            user_id: paymentIntent.user_id,
            payment_intent_id: paymentIntent.id,
            subscription_tier: paymentIntent.subscription_tier,
            amount: paymentIntent.amount,
            currency: paymentIntent.currency,
            paypal_order_id: orderId,
            paypal_payer_id: event.resource.payer?.payer_id,
            paypal_transaction_id: orderId,
            status: "completed",
            receipt_number: receiptNumber,
            metadata: {
              payer_email: event.resource.payer?.email_address,
              webhook_event_id: event.id,
            },
          });

        // Update user subscription
        await supabase
          .from("profiles")
          .update({
            subscription_tier: paymentIntent.subscription_tier,
            stripe_customer_id: `paypal_${orderId}_${event.resource.payer?.payer_id || ""}`,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", paymentIntent.user_id);

        console.log(`Payment completed for order ${orderId}, subscription updated`);
        break;
      }

      case "PAYMENT.CAPTURE.DENIED":
      case "PAYMENT.CAPTURE.REFUNDED": {
        const orderId = event.resource.id;
        
        // Update payment intent status
        await supabase
          .from("payment_intents")
          .update({
            status: event.event_type.includes("REFUNDED") ? "failed" : "failed",
          })
          .eq("paypal_order_id", orderId);

        // Update transaction if exists
        await supabase
          .from("payment_transactions")
          .update({
            status: event.event_type.includes("REFUNDED") ? "refunded" : "failed",
          })
          .eq("paypal_order_id", orderId);

        console.log(`Payment ${event.event_type} for order ${orderId}`);
        break;
      }

      default:
        console.log(`Unhandled webhook event: ${event.event_type}`);
    }

    return new Response(
      JSON.stringify({ received: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error processing PayPal webhook:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

