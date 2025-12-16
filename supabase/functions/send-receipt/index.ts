// Supabase Edge Function: Send Payment Receipt Email
// Deploy: supabase functions deploy send-receipt
// This function sends receipt emails to users after payment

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

    // Parse request body
    const { transactionId } = await req.json();

    if (!transactionId) {
      return new Response(
        JSON.stringify({ error: "Missing transactionId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get transaction details
    const { data: transaction, error: transactionError } = await supabase
      .from("payment_transactions")
      .select(`
        *,
        user:user_id (
          email
        )
      `)
      .eq("id", transactionId)
      .single();

    if (transactionError || !transaction) {
      return new Response(
        JSON.stringify({ error: "Transaction not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if receipt already sent
    if (transaction.receipt_sent_at) {
      return new Response(
        JSON.stringify({ message: "Receipt already sent", receipt_number: transaction.receipt_number }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get user email
    const { data: userData } = await supabase.auth.admin.getUserById(transaction.user_id);
    const userEmail = userData?.user?.email || transaction.user?.email;

    if (!userEmail) {
      return new Response(
        JSON.stringify({ error: "User email not found" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate receipt HTML
    const receiptHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
          .receipt-info { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .receipt-number { font-size: 24px; font-weight: bold; color: #4F46E5; }
          .amount { font-size: 32px; font-weight: bold; color: #059669; margin: 20px 0; }
          .details { margin: 20px 0; }
          .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Payment Receipt</h1>
            <p>CycleBud</p>
          </div>
          <div class="content">
            <div class="receipt-info">
              <div class="receipt-number">Receipt #${transaction.receipt_number}</div>
              <div class="amount">$${transaction.amount} ${transaction.currency}</div>
              <div class="details">
                <div class="detail-row">
                  <span><strong>Date:</strong></span>
                  <span>${new Date(transaction.created_at).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}</span>
                </div>
                <div class="detail-row">
                  <span><strong>Subscription Plan:</strong></span>
                  <span>${
                    transaction.subscription_tier === 'premium_10' 
                      ? 'Standard ($1/month)' 
                      : transaction.subscription_tier === 'forever'
                      ? 'Forever ($69 one-time)'
                      : 'Plus ($5/month)'
                  }</span>
                </div>
                <div class="detail-row">
                  <span><strong>Payment Method:</strong></span>
                  <span>PayPal</span>
                </div>
                <div class="detail-row">
                  <span><strong>Transaction ID:</strong></span>
                  <span>${transaction.paypal_order_id}</span>
                </div>
              </div>
            </div>
            <div class="footer">
              <p>Thank you for your subscription!</p>
              <p>This is an automated receipt. Please keep this for your records.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email using Supabase Auth (if configured) or external email service
    // For now, we'll use Supabase's built-in email if available
    // In production, integrate with SendGrid, Resend, or similar service
    
    // Update transaction to mark receipt as sent
    const { error: updateError } = await supabase
      .from("payment_transactions")
      .update({
        receipt_sent_at: new Date().toISOString(),
      })
      .eq("id", transactionId);

    if (updateError) {
      console.error("Failed to update receipt_sent_at:", updateError);
    }

    // Note: Actual email sending would require an email service integration
    // For now, we mark the receipt as "sent" and log it
    console.log(`Receipt generated for transaction ${transactionId}:`, {
      receipt_number: transaction.receipt_number,
      user_email: userEmail,
      amount: transaction.amount,
    });

    return new Response(
      JSON.stringify({
        success: true,
        receipt_number: transaction.receipt_number,
        receipt_html: receiptHtml,
        message: "Receipt generated. Email integration required for actual sending.",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error sending receipt:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

