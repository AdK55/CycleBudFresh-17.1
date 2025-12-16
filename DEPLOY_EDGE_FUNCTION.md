# Deploy Edge Function - Quick Guide

**Error:** "Unable to connect to payment service. This usually means the Edge Function is not deployed."

**Solution:** Deploy the `create-checkout-session` Edge Function to Supabase.

---

## Quick Deployment Steps

### Step 1: Install Supabase CLI (if not installed)

```bash
npm install -g supabase
```

Or using other package managers:
```bash
# Using Scoop (Windows)
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# Using Homebrew (Mac/Linux)
brew install supabase/tap/supabase
```

### Step 2: Login to Supabase

```bash
supabase login
```

This will open a browser window for authentication. Follow the prompts.

### Step 3: Link to Your Project

Your project ID is: `tzejojjfpfnarmkfbimt`

```bash
supabase link --project-ref tzejojjfpfnarmkfbimt
```

### Step 4: Deploy the Edge Function

```bash
supabase functions deploy create-checkout-session
```

### Step 5: Verify Deployment

```bash
supabase functions list
```

You should see `create-checkout-session` in the list.

---

## Required Secrets

Before the function will work, you need to set these secrets in Supabase:

### Option A: Via Supabase Dashboard

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Settings** > **Edge Functions** > **Secrets**
4. Add these secrets:
   - `STRIPE_SECRET_KEY` = `sk_test_...` or `sk_live_...`
   - `STRIPE_PRICE_ID_PREMIUM_10` = `price_...`
   - `STRIPE_PRICE_ID_PREMIUM_30` = `price_...`
   - `STRIPE_WEBHOOK_SECRET` = `whsec_...` (optional, for webhooks)

### Option B: Via CLI

```bash
supabase secrets set STRIPE_SECRET_KEY=sk_test_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_30=price_...
```

**Note:** `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are automatically available - you don't need to set them.

---

## Get Stripe Keys

### Stripe Secret Key:
1. Go to [Stripe Dashboard > API Keys](https://dashboard.stripe.com/apikeys)
2. Copy the **Secret key** (starts with `sk_test_` for test mode or `sk_live_` for live mode)
3. Use test mode keys for development

### Stripe Price IDs:
1. Go to [Stripe Dashboard > Products](https://dashboard.stripe.com/products)
2. Create products if they don't exist:
   - **Standard Plan**: $1/month recurring
   - **Plus Plan**: $5/month recurring
3. Copy the **Price ID** (starts with `price_`)
4. Set as `STRIPE_PRICE_ID_PREMIUM_10` and `STRIPE_PRICE_ID_PREMIUM_30`

---

## Test After Deployment

1. **Refresh your browser**
2. **Click "Continue to Secure Checkout" again**
3. **Check browser console** - should see:
   - "Making request to Edge Function: [URL]"
   - "Response received: { status: 200, ... }"
   - "Redirecting to Stripe Checkout: [URL]"
4. **Should redirect to Stripe Checkout** (not GitHub!)

---

## Troubleshooting

### Error: "Command not found: supabase"
- Install Supabase CLI (Step 1)

### Error: "Not logged in"
- Run `supabase login`

### Error: "Project not linked"
- Run `supabase link --project-ref tzejojjfpfnarmkfbimt`

### Error: "Function deployment failed"
- Check you're in the project root directory
- Verify the function file exists: `supabase/functions/create-checkout-session/index.ts`

### Still getting "Failed to fetch" after deployment
1. Check function logs: `supabase functions logs create-checkout-session`
2. Verify secrets are set: `supabase secrets list`
3. Check browser console for specific error
4. Verify the function URL in Network tab

---

## Deploy All Payment Functions (Optional)

If you want to deploy all payment-related functions:

```bash
supabase functions deploy create-checkout-session
supabase functions deploy verify-checkout-session
supabase functions deploy stripe-webhook
supabase functions deploy cancel-subscription
supabase functions deploy update-subscription
supabase functions deploy create-customer-portal-session
```

---

**After deployment, the payment button should redirect to Stripe Checkout instead of showing an error!**


