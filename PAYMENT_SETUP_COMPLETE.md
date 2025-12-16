# Payment System Setup - Complete Configuration Guide

## ✅ Current Configuration Status

### Client-Side Environment Variables (`.env` file)

**⚠️ IMPORTANT**: Create a `.env` file in the project root with the following:

```bash
# Supabase Configuration
VITE_SUPABASE_URL=https://tzejojjfpfnarmkfbimt.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR6ZWpvampmcGZuYXJta2ZiaW10Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU4MjkyOTksImV4cCI6MjA4MTQwNTI5OX0.14ha8yzda7bQlzjoqER1an7EBE1hAGd6R8Z1iAWuMhM

# Stripe Configuration (Client-Side Publishable Key)
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_51SefhhQj0QtYmcVfs71Rp2GmkZHRaxRoJn1sEErEu0h9CudkXVhE2ILSxVKfIp40ert3g862FJjBGS3CkAn1T2i800YhfEasNG
```

**Security Note**: These are publishable keys and are safe to include in client-side code. They are automatically excluded from git via `.gitignore`.

---

## 🔐 Server-Side Configuration (Supabase Secrets)

**CRITICAL**: The following secrets MUST be set in Supabase Dashboard. These are NEVER exposed to the client.

### Step 1: Access Supabase Dashboard

1. Go to https://supabase.com/dashboard
2. Select your project: `tzejojjfpfnarmkfbimt`
3. Navigate to **Project Settings** → **Edge Functions** → **Secrets**

### Step 2: Set Required Secrets

You need to set the following secrets in Supabase:

```bash
# Stripe Secret Key (get from Stripe Dashboard > Developers > API keys)
STRIPE_SECRET_KEY=sk_live_...  # Your Stripe secret key (starts with sk_live_)

# Stripe Webhook Secret (get from Stripe Dashboard > Developers > Webhooks)
STRIPE_WEBHOOK_SECRET=whsec_...  # Your webhook signing secret

# Stripe Price IDs (get from Stripe Dashboard > Products)
STRIPE_PRICE_ID_PREMIUM_10=price_...  # Price ID for Standard plan ($1/month)
STRIPE_PRICE_ID_PREMIUM_100=price_...  # Price ID for Plus plan ($5/month)
```

### Step 3: Set Secrets via Supabase CLI (Alternative)

If you have Supabase CLI installed:

```bash
# Login to Supabase
supabase login

# Link your project
supabase link --project-ref tzejojjfpfnarmkfbimt

# Set secrets
supabase secrets set STRIPE_SECRET_KEY=sk_live_...
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_100=price_...
```

**Note**: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are automatically available to Edge Functions - you don't need to set them manually.

---

## 🚀 Deployment Steps

### 1. Deploy Edge Functions

Deploy all payment-related Edge Functions:

```bash
# Make sure you're logged in and linked to the project
supabase login
supabase link --project-ref tzejojjfpfnarmkfbimt

# Deploy functions
supabase functions deploy create-checkout-session
supabase functions deploy verify-checkout-session
supabase functions deploy stripe-webhook
supabase functions deploy cancel-subscription
```

### 2. Configure Stripe Webhook

1. Go to [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
2. Click **"Add endpoint"**
3. Enter webhook URL:
   ```
   https://tzejojjfpfnarmkfbimt.supabase.co/functions/v1/stripe-webhook
   ```
4. Select events to listen to:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
5. Copy the **Signing secret** (starts with `whsec_`)
6. Set it as `STRIPE_WEBHOOK_SECRET` in Supabase Secrets

### 3. Create Stripe Products and Prices

1. Go to [Stripe Dashboard > Products](https://dashboard.stripe.com/products)
2. Create two products:

   **Product 1: Standard Plan**
   - Name: "Standard Plan"
   - Description: "Track up to 10 people"
   - Pricing: $1.00/month (recurring)
   - Copy the Price ID (starts with `price_`)
   - Set as `STRIPE_PRICE_ID_PREMIUM_10`

   **Product 2: Plus Plan**
   - Name: "Plus Plan"
   - Description: "Track up to 100 people"
   - Pricing: $5.00/month (recurring)
   - Copy the Price ID (starts with `price_`)
   - Set as `STRIPE_PRICE_ID_PREMIUM_100`

---

## 🧪 Testing the Payment System

### Local Development

1. **Start the development server:**
   ```bash
   npm run dev
   ```

2. **Verify environment variables:**
   - The app will show an error if required variables are missing
   - Check browser console for any configuration errors

3. **Test payment flow:**
   - Sign in to the app
   - Go to Dashboard
   - Click "Upgrade" for any tier
   - You should be redirected to Stripe Checkout
   - Use Stripe test card: `4242 4242 4242 4242`
   - Any future expiry date, any CVC
   - Complete payment
   - Verify subscription tier is updated

### Production Testing

**⚠️ IMPORTANT**: You're using **LIVE** Stripe keys (`pk_live_...`). This means:
- Real payments will be processed
- Use real credit cards for testing
- Monitor Stripe Dashboard for transactions
- Test with small amounts first

---

## 🔒 Security Best Practices

### ✅ What's Secure

1. **Client-Side Keys**: 
   - `VITE_SUPABASE_PUBLISHABLE_KEY` - Safe to expose (anon key)
   - `VITE_STRIPE_PUBLISHABLE_KEY` - Safe to expose (publishable key)

2. **Server-Side Secrets**:
   - `STRIPE_SECRET_KEY` - Stored in Supabase Secrets (never exposed)
   - `STRIPE_WEBHOOK_SECRET` - Stored in Supabase Secrets (never exposed)
   - `SUPABASE_SERVICE_ROLE_KEY` - Automatically available to Edge Functions

### ❌ What to NEVER Do

1. ❌ Never commit `.env` file to git (already in `.gitignore`)
2. ❌ Never put secret keys in client-side code
3. ❌ Never expose `STRIPE_SECRET_KEY` or `STRIPE_WEBHOOK_SECRET`
4. ❌ Never hardcode API keys in source files

### ✅ Current Security Status

- ✅ `.env` file is in `.gitignore`
- ✅ Secret keys are only in Supabase Secrets (server-side)
- ✅ Publishable keys are safe for client-side use
- ✅ Edge Functions use environment variables securely
- ✅ All payment processing happens server-side

---

## 📋 Checklist

Before going live, verify:

- [ ] `.env` file created with Supabase and Stripe publishable keys
- [ ] `STRIPE_SECRET_KEY` set in Supabase Secrets
- [ ] `STRIPE_WEBHOOK_SECRET` set in Supabase Secrets
- [ ] `STRIPE_PRICE_ID_PREMIUM_10` set in Supabase Secrets
- [ ] `STRIPE_PRICE_ID_PREMIUM_100` set in Supabase Secrets
- [ ] All Edge Functions deployed
- [ ] Stripe webhook configured and tested
- [ ] Stripe products and prices created
- [ ] Payment flow tested end-to-end
- [ ] Error handling verified
- [ ] Subscription cancellation tested

---

## 🐛 Troubleshooting

### Issue: "Stripe is not configured"
**Solution:**
1. Check `.env` file exists in project root
2. Verify `VITE_STRIPE_PUBLISHABLE_KEY` is set
3. Restart dev server: `npm run dev`
4. Clear browser cache

### Issue: "Failed to create checkout session"
**Solution:**
1. Check Supabase Secrets are set correctly
2. Verify Edge Function is deployed: `supabase functions list`
3. Check Edge Function logs: `supabase functions logs create-checkout-session`
4. Verify Stripe secret key is correct

### Issue: "Webhook verification failed"
**Solution:**
1. Verify `STRIPE_WEBHOOK_SECRET` matches the secret from Stripe Dashboard
2. Check webhook URL is correct in Stripe Dashboard
3. Verify webhook events are selected correctly
4. Check Edge Function logs: `supabase functions logs stripe-webhook`

### Issue: "Payment not updating subscription"
**Solution:**
1. Check webhook is receiving events in Stripe Dashboard
2. Verify `stripe-webhook` function is deployed
3. Check database permissions for `profiles` table
4. Review Edge Function logs for errors

---

## 📚 Additional Resources

- [Stripe API Documentation](https://stripe.com/docs/api)
- [Supabase Edge Functions Guide](https://supabase.com/docs/guides/functions)
- [Stripe Webhooks Guide](https://stripe.com/docs/webhooks)
- [Supabase Secrets Management](https://supabase.com/docs/guides/functions/secrets)

---

## ✅ Configuration Complete

Your payment system is now configured with:
- ✅ Supabase project: `tzejojjfpfnarmkfbimt`
- ✅ Stripe publishable key: `pk_live_51SefhhQj0QtYmcVfs71Rp2GmkZHRaxRoJn1sEErEu0h9CudkXVhE2ILSxVKfIp40ert3g862FJjBGS3CkAn1T2i800YhfEasNG`
- ✅ Client-side environment variables configured
- ⚠️ **Action Required**: Set server-side secrets in Supabase Dashboard

**Next Steps:**
1. Set Supabase Secrets (see Step 2 above)
2. Deploy Edge Functions
3. Configure Stripe Webhook
4. Test payment flow

