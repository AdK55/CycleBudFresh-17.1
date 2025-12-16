// Supabase Edge Function: Verify Google Play Billing Purchase
// This function verifies Google Play purchases and updates user subscription
// Required for Android apps to comply with Google Play policies

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Validate required environment variables
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const googleServiceAccountKey = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_KEY");

if (!supabaseUrl) {
  throw new Error("SUPABASE_URL is not set");
}
if (!supabaseServiceKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Verify Google Play purchase using Google Play Developer API
 * Note: This requires a service account with Google Play Developer API access
 */
async function verifyGooglePurchase(
  packageName: string,
  productId: string,
  purchaseToken: string
): Promise<any> {
  // Google Play Developer API endpoint
  // This requires OAuth 2.0 authentication with a service account
  // For production, you'll need to set up Google Cloud service account
  
  if (!googleServiceAccountKey) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is not set. Please configure Google service account.");
  }
  
  try {
    // Parse service account key
    const serviceAccount = JSON.parse(googleServiceAccountKey);
    
    // Google Play Developer API v3 endpoint
    const apiUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/subscriptions/${productId}/tokens/${purchaseToken}`;
    
    // For production, you'll need to:
    // 1. Create a Google Cloud service account
    // 2. Grant it access to Google Play Developer API
    // 3. Generate a JWT token for authentication
    // 4. Use that token to call the API
    
    // This is a simplified version - full implementation requires OAuth 2.0
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${await getGoogleAccessToken(serviceAccount)}`,
      },
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Google verification failed: ${response.status} - ${errorText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error("Error verifying Google purchase:", error);
    throw error;
  }
}

/**
 * Get Google OAuth 2.0 access token using service account
 * This is a simplified version - full implementation requires proper JWT signing
 */
async function getGoogleAccessToken(serviceAccount: any): Promise<string> {
  // In production, you need to:
  // 1. Create a JWT token signed with the service account private key
  // 2. Exchange it for an access token
  // 3. Use that access token to call Google Play API
  
  // For now, this is a placeholder
  // You'll need to implement proper OAuth 2.0 flow
  throw new Error("Google OAuth 2.0 implementation required. Please set up Google Cloud service account.");
}

/**
 * Map Google product ID to subscription tier
 */
function mapGoogleProductToTier(productId: string): string | null {
  // Map your Google Play product IDs to subscription tiers
  // Update these to match your Google Play Console product IDs
  const productMap: Record<string, string> = {
    "premium_10": "premium_10",
    "premium_30": "premium_30",
    "forever": "forever",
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
    const { packageName, productId, purchaseToken } = await req.json();
    
    if (!packageName || !productId || !purchaseToken) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: packageName, productId, purchaseToken" }),
        { 
          status: 400, 
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          } 
        }
      );
    }

    // Verify purchase with Google
    const verificationResult = await verifyGooglePurchase(packageName, productId, purchaseToken);
    
    // Check if purchase is valid
    if (verificationResult.purchaseState !== 0) {
      return new Response(
        JSON.stringify({ 
          error: "Purchase verification failed",
          purchaseState: verificationResult.purchaseState,
          message: getGooglePurchaseStateMessage(verificationResult.purchaseState),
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

    // Map product ID to subscription tier
    const tier = mapGoogleProductToTier(productId);
    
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

    // Extract order ID
    const orderId = verificationResult.orderId;

    // Update user profile
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        subscription_tier: tier,
        payment_provider: "google",
        google_purchase_token: purchaseToken,
        google_order_id: orderId,
        google_product_id: productId,
        subscription_status: "active",
        subscription_current_period_end: new Date(verificationResult.expiryTimeMillis).toISOString(),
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
      amount: 0, // Google handles pricing
      currency: "USD",
      status: "completed",
      payment_provider: "google",
      google_purchase_token: purchaseToken,
      tier: tier,
      created_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({
        success: true,
        tier,
        orderId,
        purchaseToken,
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
    console.error("Error in verify-google-purchase:", error);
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
 * Get human-readable message for Google purchase state codes
 */
function getGooglePurchaseStateMessage(state: number): string {
  const stateMessages: Record<number, string> = {
    0: "Purchased",
    1: "Canceled",
    2: "Pending",
  };
  
  return stateMessages[state] || `Unknown purchase state: ${state}`;
}
