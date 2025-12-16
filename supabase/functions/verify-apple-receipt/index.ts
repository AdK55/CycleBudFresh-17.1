// Supabase Edge Function: Verify Apple In-App Purchase Receipt
// This function verifies Apple IAP receipts and updates user subscription
// Required for iOS apps to comply with App Store policies

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Validate required environment variables
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl) {
  throw new Error("SUPABASE_URL is not set");
}
if (!supabaseServiceKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Apple App Store verification endpoints
const APPLE_SANDBOX_URL = "https://sandbox.itunes.apple.com/verifyReceipt";
const APPLE_PRODUCTION_URL = "https://buy.itunes.apple.com/verifyReceipt";

/**
 * Verify Apple receipt with Apple's servers
 */
async function verifyAppleReceipt(
  receiptData: string,
  isProduction: boolean = true
): Promise<any> {
  const url = isProduction ? APPLE_PRODUCTION_URL : APPLE_SANDBOX_URL;
  
  // Get Apple shared secret from environment (optional but recommended)
  const sharedSecret = Deno.env.get("APPLE_SHARED_SECRET");
  
  const requestBody: any = {
    "receipt-data": receiptData,
  };
  
  if (sharedSecret) {
    requestBody["password"] = sharedSecret;
  }
  
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });
    
    if (!response.ok) {
      throw new Error(`Apple verification failed: ${response.statusText}`);
    }
    
    const result = await response.json();
    
    // If production verification fails with 21007, try sandbox
    if (result.status === 21007 && isProduction) {
      console.log("Production receipt failed, trying sandbox...");
      return verifyAppleReceipt(receiptData, false);
    }
    
    return result;
  } catch (error) {
    console.error("Error verifying Apple receipt:", error);
    throw error;
  }
}

/**
 * Map Apple product ID to subscription tier
 */
function mapAppleProductToTier(productId: string): string | null {
  // Map your Apple product IDs to subscription tiers
  // Update these to match your App Store Connect product IDs
  const productMap: Record<string, string> = {
    "com.cyclebud.premium_10": "premium_10",
    "com.cyclebud.premium_30": "premium_30",
    "com.cyclebud.forever": "forever",
  };
  
  return productMap[productId] || null;
}

serve(async (req) => {
  try {
    // CORS headers
    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        },
      });
    }

    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { 
          status: 401, 
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          } 
        }
      );
    }

    // Verify user token
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid authentication token" }),
        { 
          status: 401, 
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          } 
        }
      );
    }

    // Parse request body
    const { receiptData } = await req.json();
    
    if (!receiptData) {
      return new Response(
        JSON.stringify({ error: "Missing receipt data" }),
        { 
          status: 400, 
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          } 
        }
      );
    }

    // Verify receipt with Apple
    const verificationResult = await verifyAppleReceipt(receiptData);
    
    // Check verification status
    if (verificationResult.status !== 0) {
      return new Response(
        JSON.stringify({ 
          error: "Receipt verification failed",
          status: verificationResult.status,
          message: getAppleStatusMessage(verificationResult.status),
        }),
        { 
          status: 400, 
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          } 
        }
      );
    }

    // Extract receipt info
    const receipt = verificationResult.receipt;
    const latestReceiptInfo = verificationResult.latest_receipt_info || receipt.in_app?.[receipt.in_app.length - 1];
    
    if (!latestReceiptInfo) {
      return new Response(
        JSON.stringify({ error: "No purchase information found in receipt" }),
        { 
          status: 400, 
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          } 
        }
      );
    }

    const productId = latestReceiptInfo.product_id;
    const transactionId = latestReceiptInfo.transaction_id;
    const originalTransactionId = latestReceiptInfo.original_transaction_id;
    
    // Map product ID to subscription tier
    const tier = mapAppleProductToTier(productId);
    
    if (!tier) {
      return new Response(
        JSON.stringify({ error: `Unknown product ID: ${productId}` }),
        { 
          status: 400, 
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          } 
        }
      );
    }

    // Update user profile
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        subscription_tier: tier,
        payment_provider: "apple",
        apple_transaction_id: transactionId,
        apple_original_transaction_id: originalTransactionId,
        apple_product_id: productId,
        subscription_status: "active",
        subscription_current_period_end: new Date(parseInt(latestReceiptInfo.expires_date_ms)).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Error updating profile:", updateError);
      return new Response(
        JSON.stringify({ error: "Failed to update subscription" }),
        { 
          status: 500, 
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          } 
        }
      );
    }

    // Log payment transaction
    await supabase.from("payment_transactions").insert({
      user_id: user.id,
      amount: 0, // Apple handles pricing
      currency: "USD",
      status: "completed",
      payment_provider: "apple",
      apple_transaction_id: transactionId,
      tier: tier,
      created_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({
        success: true,
        tier,
        transactionId,
        message: "Subscription activated successfully",
      }),
      { 
        status: 200, 
        headers: { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        } 
      }
    );
  } catch (error) {
    console.error("Error in verify-apple-receipt:", error);
    return new Response(
      JSON.stringify({ 
        error: error.message || "Internal server error" 
      }),
      { 
        status: 500, 
        headers: { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        } 
      }
    );
  }
});

/**
 * Get human-readable message for Apple receipt status codes
 */
function getAppleStatusMessage(status: number): string {
  const statusMessages: Record<number, string> = {
    21000: "The App Store could not read the receipt data",
    21002: "The receipt data property was malformed or missing",
    21003: "The receipt could not be authenticated",
    21004: "The shared secret does not match",
    21005: "The receipt server is not available",
    21006: "This receipt is valid but the subscription has expired",
    21007: "This receipt is from the test environment, but was sent to the production environment",
    21008: "This receipt is from the production environment, but was sent to the test environment",
    21010: "This receipt could not be authorized",
  };
  
  return statusMessages[status] || `Unknown status code: ${status}`;
}
