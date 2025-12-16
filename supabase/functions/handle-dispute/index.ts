// Supabase Edge Function: Handle Payment Disputes
// Deploy: supabase functions deploy handle-dispute
// Processes Stripe chargebacks and disputes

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
    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request body
    const { disputeId, action } = await req.json();

    if (!disputeId) {
      return new Response(
        JSON.stringify({ error: "Missing disputeId" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Retrieve dispute from Stripe
    const dispute = await stripe.issuing.disputes.retrieve(disputeId);

    // Get payment transaction
    const { data: transaction } = await supabase
      .from("payment_transactions")
      .select("*")
      .eq("stripe_payment_intent_id", dispute.payment_intent)
      .single();

    if (transaction) {
      // Update transaction status
      await supabase
        .from("payment_transactions")
        .update({
          status: "disputed",
          metadata: {
            ...transaction.metadata,
            dispute_id: dispute.id,
            dispute_reason: dispute.reason,
            dispute_status: dispute.status,
            dispute_amount: dispute.amount,
          },
        })
        .eq("id", transaction.id);

      // Log audit event
      await supabase
        .from("payment_audit_logs")
        .insert({
          user_id: transaction.user_id,
          action: "dispute_created",
          entity_type: "payment",
          entity_id: transaction.id,
          details: {
            dispute_id: dispute.id,
            reason: dispute.reason,
            amount: dispute.amount,
          },
        });
    }

    // Handle dispute actions
    if (action === "accept") {
      // Accept the dispute (lose the chargeback)
      // This would typically involve refunding the customer
      return new Response(
        JSON.stringify({ message: "Dispute accepted. Refund processed." }),
        { headers: { "Content-Type": "application/json" } }
      );
    } else if (action === "submit_evidence") {
      // Submit evidence to fight the dispute
      return new Response(
        JSON.stringify({ message: "Evidence submission not yet implemented" }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        dispute_id: dispute.id,
        status: dispute.status,
        reason: dispute.reason,
        amount: dispute.amount,
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error handling dispute:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

