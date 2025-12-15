# Payment Integration Guide

This document outlines the payment integration setup for Cycle Companion, following industry best practices for web and mobile app payments.

## Web App Payments (Stripe Checkout)

### Overview
For web applications, we use **Stripe Checkout**, which is the industry standard for secure subscription payments. Stripe handles PCI compliance, payment processing, and provides a seamless checkout experience.

### Backend API Endpoints Required

The following Supabase Edge Functions have been created in `supabase/functions/`:
- `create-checkout-session` - Creates Stripe Checkout sessions
- `verify-checkout-session` - Verifies completed checkout sessions
- `stripe-webhook` - Handles Stripe webhook events
- `cancel-subscription` - Cancels user subscriptions

See `supabase/functions/README.md` for setup instructions.

#### 1. Create Checkout Session
**Endpoint:** `POST /api/create-checkout-session`

**Request Body:**
```json
{
  "tier": "premium_10" | "premium_100",
  "userId": "user-uuid",
  "successUrl": "https://yourapp.com/dashboard?session_id={CHECKOUT_SESSION_ID}",
  "cancelUrl": "https://yourapp.com/dashboard?canceled=true"
}
```

**Response:**
```json
{
  "url": "https://checkout.stripe.com/pay/...",
  "sessionId": "cs_..."
}
```

**Implementation Example (Supabase Edge Function):**
```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  apiVersion: "2023-10-16",
});

const PRICE_IDS = {
  premium_10: "price_...", // Your Stripe Price ID for Standard plan
  premium_100: "price_...", // Your Stripe Price ID for Plus plan
};

serve(async (req) => {
  const { tier, userId, successUrl, cancelUrl } = await req.json();

  const session = await stripe.checkout.sessions.create({
    customer_email: userEmail, // Get from Supabase auth
    payment_method_types: ["card"],
    line_items: [
      {
        price: PRICE_IDS[tier],
        quantity: 1,
      },
    ],
    mode: "subscription",
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      userId,
      tier,
    },
    subscription_data: {
      metadata: {
        userId,
        tier,
      },
    },
  });

  return new Response(
    JSON.stringify({ url: session.url, sessionId: session.id }),
    { headers: { "Content-Type": "application/json" } }
  );
});
```

#### 2. Verify Checkout Session
**Endpoint:** `GET /api/verify-checkout-session?session_id=cs_...`

**Response:**
```json
{
  "subscription_tier": "premium_10",
  "stripe_customer_id": "cus_...",
  "status": "complete"
}
```

**Implementation:**
```typescript
serve(async (req) => {
  const url = new URL(req.url);
  const sessionId = url.searchParams.get("session_id");

  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status === "paid") {
    // Update user profile in Supabase
    const { userId, tier } = session.metadata;
    
    await supabase
      .from("profiles")
      .update({
        subscription_tier: tier,
        stripe_customer_id: session.customer,
      })
      .eq("user_id", userId);
  }

  return new Response(
    JSON.stringify({
      subscription_tier: session.metadata.tier,
      stripe_customer_id: session.customer,
      status: session.payment_status,
    }),
    { headers: { "Content-Type": "application/json" } }
  );
});
```

#### 3. Stripe Webhook Handler
**Endpoint:** `POST /api/stripe-webhook`

This endpoint handles Stripe webhook events for subscription updates, cancellations, and renewals.

**Key Events to Handle:**
- `checkout.session.completed` - Initial subscription creation
- `customer.subscription.updated` - Subscription tier changes
- `customer.subscription.deleted` - Subscription cancellation
- `invoice.payment_succeeded` - Successful payment
- `invoice.payment_failed` - Failed payment

**Implementation:**
```typescript
serve(async (req) => {
  const signature = req.headers.get("stripe-signature");
  const body = await req.text();

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      Deno.env.get("STRIPE_WEBHOOK_SECRET")
    );
  } catch (err) {
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
      const session = event.data.object;
      // Update user subscription
      break;
    
    case "customer.subscription.updated":
      const subscription = event.data.object;
      // Update subscription tier
      break;
    
    case "customer.subscription.deleted":
      // Downgrade user to free tier
      break;
  }

  return new Response(JSON.stringify({ received: true }));
});
```

### Environment Variables Required
```
STRIPE_SECRET_KEY=sk_...
STRIPE_PUBLISHABLE_KEY=pk_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

## Mobile App Payments (App Store & Google Play)

### iOS - Apple App Store

#### Requirements
- Use **StoreKit 2** framework (iOS 15+)
- Implement server-side receipt validation
- Handle App Store Server Notifications

#### Implementation Steps

1. **Configure Products in App Store Connect**
   - Create subscription products for each tier
   - Set pricing and availability

2. **Client-Side (React Native / Swift)**
```swift
import StoreKit

// Purchase subscription
func purchaseSubscription(productId: String) async {
    do {
        let result = try await Product.products(for: [productId]).first?.purchase()
        // Send receipt to backend for validation
    } catch {
        // Handle error
    }
}
```

3. **Backend Validation**
   - Use App Store Server API to validate receipts
   - Verify subscription status
   - Update user profile based on subscription

#### App Store Server API Endpoint
```
POST https://api.storekit.itunes.apple.com/inApps/v1/notifications
```

### Android - Google Play

#### Requirements
- Use **Google Play Billing Library 5.0+**
- Implement server-side purchase verification
- Handle Google Play Developer API notifications

#### Implementation Steps

1. **Configure Products in Google Play Console**
   - Create subscription products
   - Set pricing and availability

2. **Client-Side (React Native / Kotlin)**
```kotlin
// Purchase subscription
val params = BillingFlowParams.newBuilder()
    .setSkuDetails(skuDetails)
    .build()
billingClient.launchBillingFlow(activity, params)
```

3. **Backend Validation**
   - Use Google Play Developer API to verify purchases
   - Check subscription status
   - Update user profile

#### Google Play Developer API
```
POST https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{packageName}/purchases/subscriptions/{subscriptionId}/tokens/{token}:verify
```

---

## Best Practices

### Security
1. **Never process payments directly from client**
   - All payment processing must happen on the backend
   - Validate all payment data server-side

2. **Use HTTPS everywhere**
   - All payment endpoints must use HTTPS
   - Never expose API keys in client code

3. **Verify webhooks**
   - Always verify webhook signatures
   - Use idempotency keys to prevent duplicate processing

### User Experience
1. **Clear pricing**
   - Display prices clearly
   - Show billing frequency (monthly/yearly)
   - Include cancellation policy

2. **Seamless checkout**
   - Minimize steps in checkout flow
   - Save payment methods for future use
   - Provide clear success/error messages

3. **Subscription management**
   - Allow users to upgrade/downgrade easily
   - Provide clear cancellation process
   - Send email confirmations

### Compliance
1. **PCI DSS Compliance**
   - Stripe handles PCI compliance for web
   - App stores handle compliance for mobile

2. **GDPR Compliance**
   - Obtain consent for payment processing
   - Allow data deletion requests
   - Provide privacy policy

3. **Tax Compliance**
   - Stripe handles tax calculation
   - App stores handle tax for mobile apps

---

## Testing

### Stripe Test Mode
- Use Stripe test cards: `4242 4242 4242 4242`
- Test webhook events using Stripe CLI
- Use test API keys in development

### App Store Sandbox
- Create sandbox test accounts
- Test in-app purchases in sandbox environment
- Use App Store Connect for testing

### Google Play Testing
- Use license testing accounts
- Test purchases in internal testing track
- Use Google Play Console for testing

---

## Support

For payment issues:
- Stripe: https://support.stripe.com
- Apple: https://developer.apple.com/support
- Google: https://support.google.com/googleplay/android-developer

