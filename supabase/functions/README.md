# Supabase Edge Functions for Payment Integration

This directory contains Supabase Edge Functions for handling Stripe payment processing.

## Setup Instructions

### 1. Install Supabase CLI
```bash
npm install -g supabase
```

### 2. Login to Supabase
```bash
supabase login
```

### 3. Link Your Project
```bash
supabase link --project-ref your-project-ref
```

### 4. Set Environment Variables

Set the following secrets in your Supabase project:

```bash
# Stripe API Keys (get from https://dashboard.stripe.com/apikeys)
supabase secrets set STRIPE_SECRET_KEY=sk_live_...
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...

# Stripe Price IDs (get from https://dashboard.stripe.com/products)
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_100=price_...

# Supabase (automatically available, but verify)
# SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are automatically injected
```

### 5. Deploy Functions

Deploy each function:

```bash
# Create checkout session
supabase functions deploy create-checkout-session

# Verify checkout session
supabase functions deploy verify-checkout-session

# Stripe webhook handler
supabase functions deploy stripe-webhook

# Cancel subscription
supabase functions deploy cancel-subscription
```

### 6. Configure Stripe Webhook

1. Go to [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
2. Click "Add endpoint"
3. Enter your webhook URL: `https://your-project.supabase.co/functions/v1/stripe-webhook`
4. Select events to listen to:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
5. Copy the webhook signing secret and set it as `STRIPE_WEBHOOK_SECRET`

### 7. Create Stripe Products and Prices

1. Go to [Stripe Dashboard > Products](https://dashboard.stripe.com/products)
2. Create two products:
   - **Standard Plan** ($1/month)
     - Type: Recurring
     - Billing period: Monthly
     - Copy the Price ID and set as `STRIPE_PRICE_ID_PREMIUM_10`
   - **Plus Plan** ($5/month)
     - Type: Recurring
     - Billing period: Monthly
     - Copy the Price ID and set as `STRIPE_PRICE_ID_PREMIUM_100`

## Testing

### Test Mode

1. Use Stripe test mode API keys
2. Use test price IDs
3. Test with Stripe test cards:
   - Success: `4242 4242 4242 4242`
   - Decline: `4000 0000 0000 0002`

### Local Testing

```bash
# Serve functions locally
supabase functions serve

# Test with curl
curl -X POST http://localhost:54321/functions/v1/create-checkout-session \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"tier":"premium_10","userId":"user-id","successUrl":"http://localhost:5173/dashboard","cancelUrl":"http://localhost:5173/dashboard"}'
```

## Function Details

### create-checkout-session
Creates a Stripe Checkout session for subscription purchase.

**Input:**
```json
{
  "tier": "premium_10" | "premium_100",
  "userId": "uuid",
  "successUrl": "https://...",
  "cancelUrl": "https://..."
}
```

**Output:**
```json
{
  "url": "https://checkout.stripe.com/...",
  "sessionId": "cs_..."
}
```

### verify-checkout-session
Verifies a completed Stripe Checkout session and updates user subscription.

**Query Params:**
- `session_id`: Stripe Checkout Session ID

**Output:**
```json
{
  "subscription_tier": "premium_10",
  "stripe_customer_id": "cus_...",
  "status": "complete"
}
```

### stripe-webhook
Handles Stripe webhook events for subscription lifecycle management.

**Events Handled:**
- `checkout.session.completed` - Initial subscription
- `customer.subscription.updated` - Subscription changes
- `customer.subscription.deleted` - Subscription cancellation
- `invoice.payment_succeeded` - Successful payment
- `invoice.payment_failed` - Failed payment

### cancel-subscription
Cancels a user's active subscription at the end of the billing period.

**Input:**
```json
{
  "userId": "uuid"
}
```

**Output:**
```json
{
  "message": "Subscription will be canceled at the end of the billing period",
  "cancel_at": 1234567890
}
```

## Security Notes

- All functions verify user authentication via Supabase Auth
- Webhook signature verification prevents unauthorized requests
- Never expose Stripe secret keys in client code
- Use environment variables for all sensitive data
- Implement rate limiting in production

