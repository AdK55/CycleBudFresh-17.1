// Supabase Edge Function: Stripe Webhook Handler
// Deploy: supabase functions deploy stripe-webhook
// Configure webhook in Stripe Dashboard: https://dashboard.stripe.com/webhooks
// Webhook URL: https://your-project.supabase.co/functions/v1/stripe-webhook

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Validate required environment variables
const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!stripeSecretKey) {
  throw new Error("STRIPE_SECRET_KEY is not set");
}
if (!webhookSecret) {
  throw new Error("STRIPE_WEBHOOK_SECRET is not set");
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
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      return new Response(
        JSON.stringify({ error: "Missing stripe-signature header" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const body = await req.text();

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify webhook signature
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      return new Response(
        JSON.stringify({ error: `Webhook Error: ${err.message}` }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Handle different event types
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        
        // Handle both subscription and one-time payments
        if ((session.mode === "subscription" || session.mode === "payment") && session.metadata?.userId) {
          const { userId, tier } = session.metadata;

          // Check if already processed (idempotency)
          const { data: existingProfile } = await supabase
            .from("profiles")
            .select("subscription_tier, stripe_subscription_id")
            .eq("user_id", userId)
            .single();

          // Skip if already at this tier and has subscription ID (for subscriptions)
          if (session.mode === "subscription" && existingProfile?.subscription_tier === tier && existingProfile?.stripe_subscription_id) {
            console.log(`Subscription already processed for user ${userId}, tier ${tier}`);
            break;
          }

          // Retrieve full session with subscription details
          const fullSession = await stripe.checkout.sessions.retrieve(session.id, {
            expand: ['subscription']
          });

          // Update user profile
          const updateData: any = {
            subscription_tier: tier,
            stripe_customer_id: session.customer as string,
            updated_at: new Date().toISOString(),
          };

          // Store subscription ID if this is a subscription
          if (fullSession.subscription) {
            updateData.stripe_subscription_id = typeof fullSession.subscription === 'string' 
              ? fullSession.subscription 
              : fullSession.subscription.id;
            
            // Store subscription metadata
            if (typeof fullSession.subscription !== 'string') {
              updateData.subscription_status = fullSession.subscription.status;
              updateData.subscription_current_period_end = new Date(fullSession.subscription.current_period_end * 1000).toISOString();
            }
          }

          await supabase
            .from("profiles")
            .update(updateData)
            .eq("user_id", userId);

          // Record payment transaction
          const transactionResult = await supabase
            .from("payment_transactions")
            .insert({
              user_id: userId,
              subscription_tier: tier,
              amount: session.amount_total ? session.amount_total / 100 : 0,
              currency: session.currency || 'usd',
              stripe_checkout_session_id: session.id,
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
                action: "webhook_received",
                entity_type: "webhook",
                entity_id: event.id,
                details: {
                  event_type: event.type,
                  tier,
                  session_id: session.id,
                  transaction_id: transactionResult.data?.id,
                },
                created_at: new Date().toISOString(),
              });
          } catch (auditError) {
            console.error("Failed to log audit event:", auditError);
          }
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          // Determine tier from subscription
          const priceId = subscription.items.data[0]?.price.id;
          let tier = "free";
          
          if (priceId === Deno.env.get("STRIPE_PRICE_ID_PREMIUM_10")) {
            tier = "premium_10";
          } else if (priceId === Deno.env.get("STRIPE_PRICE_ID_PREMIUM_100")) {
            tier = "premium_100";
          }

          // Update subscription tier and metadata
          await supabase
            .from("profiles")
            .update({
              subscription_tier: tier,
              stripe_subscription_id: subscription.id,
              subscription_status: subscription.status,
              subscription_current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
              subscription_cancel_at_period_end: subscription.cancel_at_period_end,
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", userId);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          // Downgrade to free tier and clear subscription data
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
        }
        break;
      }

      case "invoice.payment_succeeded": {
        // Payment was successful - subscription is active
        const invoice = event.data.object as Stripe.Invoice;
        const userId = invoice.metadata?.userId;
        
        if (userId && invoice.subscription) {
          // Update subscription status to active
          await supabase
            .from("profiles")
            .update({
              subscription_status: "active",
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", userId);
          
          // Record successful payment
          await supabase
            .from("payment_transactions")
            .insert({
              user_id: userId,
              subscription_tier: invoice.metadata?.tier || "unknown",
              amount: invoice.amount_paid / 100,
              currency: invoice.currency,
              stripe_checkout_session_id: invoice.checkout_session as string || null,
              stripe_customer_id: invoice.customer as string,
              stripe_subscription_id: typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription.id,
              status: 'completed',
              receipt_number: `REC-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
              created_at: new Date().toISOString(),
              metadata: { invoice_id: invoice.id },
            });
        }
        break;
      }

      case "invoice.payment_failed": {
        // Payment failed - notify user and update status
        const invoice = event.data.object as Stripe.Invoice;
        const userId = invoice.metadata?.userId;
        
        if (userId && invoice.subscription) {
          // Update subscription status
          await supabase
            .from("profiles")
            .update({
              subscription_status: "past_due",
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", userId);
          
          // Record failed payment attempt
          await supabase
            .from("payment_transactions")
            .insert({
              user_id: userId,
              subscription_tier: invoice.metadata?.tier || "unknown",
              amount: invoice.amount_due / 100,
              currency: invoice.currency,
              stripe_checkout_session_id: invoice.checkout_session as string || null,
              stripe_customer_id: invoice.customer as string,
              stripe_subscription_id: typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription.id,
              status: 'failed',
              receipt_number: `FAIL-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
              created_at: new Date().toISOString(),
              metadata: { 
                invoice_id: invoice.id,
                failure_reason: invoice.last_payment_error?.message || "Unknown error",
                attempt_count: invoice.attempt_count,
              },
            });
          
          // Send notification email to user about failed payment
          // Note: Requires email service to be configured (EMAIL_PROVIDER, EMAIL_API_KEY)
          try {
            const { email: userEmail } = await supabase
              .from("profiles")
              .select("email")
              .eq("user_id", userId)
              .single();

            if (userEmail?.email) {
              // Call email service Edge Function if available
              // For now, log the email that would be sent
              console.log(`Would send payment failed email to ${userEmail.email}`, {
                tier: invoice.metadata?.tier,
                amount: invoice.amount_due / 100,
                invoice_id: invoice.id,
              });
            }
          } catch (emailError) {
            console.error("Failed to send payment failed email:", emailError);
          }
          
          console.log(`Payment failed for user ${userId}, invoice ${invoice.id}`);
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

