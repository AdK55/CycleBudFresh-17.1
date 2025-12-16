# Payment System Implementation - Step-by-Step Action Plan

## 📋 Overview

This document lists **exact step-by-step actions** required to complete the payment system implementation. The code is already written, but configuration and deployment steps are needed.

---

## ✅ Code Implementation Status

### ✅ What's Already Done

1. **Frontend Code** ✅
   - Payment page (`src/pages/PaymentPage.tsx`)
   - Payment hook (`src/hooks/usePayment.tsx`)
   - Stripe configuration (`src/lib/stripe-config.ts`)
   - Environment validation (`src/lib/env.ts`)

2. **Backend Edge Functions** ✅
   - `create-checkout-session` - Creates Stripe checkout sessions
   - `verify-checkout-session` - Verifies payments after checkout
   - `stripe-webhook` - Handles Stripe webhook events
   - `cancel-subscription` - Cancels user subscriptions

3. **Database Migrations** ✅
   - Payment tables created (if migrations run)
   - Subscription tier support (free, premium_10, premium_100, forever)

4. **Security** ✅
   - No hardcoded credentials
   - Proper client/server key separation
   - Environment variable validation

---

## ⚠️ Required Actions (Must Complete)

### Step 1: Create Local `.env` File

**Action Required:**
1. Create a file named `.env` in the project root directory (`C:\Users\strat\CycleBudFresh-backup1\.env`)
2. Add the following content:

```bash
# Supabase Configuration
VITE_SUPABASE_URL=https://tzejojjfpfnarmkfbimt.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR6ZWpvampmcGZuYXJta2ZiaW10Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU4MjkyOTksImV4cCI6MjA4MTQwNTI5OX0.14ha8yzda7bQlzjoqER1an7EBE1hAGd6R8Z1iAWuMhM

# Stripe Configuration (Client-Side Publishable Key)
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_51SefhhQj0QtYmcVfs71Rp2GmkZHRaxRoJn1sEErEu0h9CudkXVhE2ILSxVKfIp40ert3g862FJjBGS3CkAn1T2i800YhfEasNG
```

**Why:** The frontend needs these environment variables to connect to Supabase and Stripe.

**Verification:** After creating, restart your dev server (`npm run dev`) and check browser console for any missing variable errors.

---

### Step 2: Verify Database Migrations Are Applied

**Action Required:**
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select project: `tzejojjfpfnarmkfbimt`
3. Navigate to **SQL Editor**
4. Run this query to check if payment tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('payment_intents', 'payment_transactions', 'profiles');
```

**Expected Result:** Should return 3 rows (all three tables)

**If Tables Don't Exist:**
1. Go to **SQL Editor** in Supabase Dashboard
2. Run migration files in this order:
   - `supabase/migrations/20251214183844_445e1dfe-0c48-4bc8-887a-2a79ef67a371.sql` (creates profiles table)
   - `supabase/migrations/20241215000000_fix_subscription_tiers.sql` (fixes subscription tiers)
   - `supabase/migrations/20250120000000_create_payment_system.sql` (creates payment tables)
   - `supabase/migrations/20250120000003_update_payment_system_stripe.sql` (updates for Stripe)
   - `supabase/migrations/20250121000000_add_forever_tier.sql` (adds forever tier)

**Alternative:** Use `RUN_ALL_MIGRATIONS.sql` if available - it contains all migrations in correct order.

**Why:** The payment system requires these database tables to track payments and subscriptions.

---

### Step 3: Get Stripe Secret Key

**Action Required:**
1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to **Developers** → **API keys**
3. Ensure you're in **Live mode** (toggle in top right)
4. Under **Secret key**, click **Reveal test key** or **Reveal live key**
5. Copy the secret key (starts with `sk_live_...` or `sk_test_...`)
6. Save it securely - you'll need it in Step 4

**Important:** 
- If using live mode: Secret key starts with `sk_live_`
- If testing: Switch to test mode and use `sk_test_` key
- Never share or commit this key

**Why:** Edge Functions need this to create Stripe checkout sessions and verify payments server-side.

---

### Step 4: Set Supabase Secrets (Server-Side Configuration)

**Action Required - Option A (Dashboard):**
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select project: `tzejojjfpfnarmkfbimt`
3. Navigate to **Project Settings** → **Edge Functions** → **Secrets**
4. Click **Add Secret** and add each of the following:

   - **Secret 1:**
     - Name: `STRIPE_SECRET_KEY`
     - Value: (Paste the secret key from Step 3)
   
   - **Secret 2:** (Will get in Step 5)
     - Name: `STRIPE_WEBHOOK_SECRET`
     - Value: (Leave empty for now, fill after Step 5)
   
   - **Secret 3:** (Will get in Step 6)
     - Name: `STRIPE_PRICE_ID_PREMIUM_10`
     - Value: (Leave empty for now, fill after Step 6)
   
   - **Secret 4:** (Will get in Step 6)
     - Name: `STRIPE_PRICE_ID_PREMIUM_100`
     - Value: (Leave empty for now, fill after Step 6)

**Action Required - Option B (CLI):**
```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref tzejojjfpfnarmkfbimt

# Set secrets (replace with actual values)
supabase secrets set STRIPE_SECRET_KEY=sk_live_...
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...  # Get in Step 5
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...  # Get in Step 6
supabase secrets set STRIPE_PRICE_ID_PREMIUM_100=price_...  # Get in Step 6
```

**Why:** Edge Functions need these secrets to communicate with Stripe securely. These are never exposed to the client.

---

### Step 5: Create Stripe Products and Prices

**Action Required:**
1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to **Products** → **Add product**
3. Create **Product 1 - Standard Plan:**
   - Name: `Standard Plan`
   - Description: `Track up to 10 people`
   - Pricing model: `Recurring`
   - Price: `$1.00 USD`
   - Billing period: `Monthly`
   - Click **Save product**
   - **Copy the Price ID** (starts with `price_...`) - This is `STRIPE_PRICE_ID_PREMIUM_10`
   
4. Create **Product 2 - Plus Plan:**
   - Name: `Plus Plan`
   - Description: `Track up to 100 people`
   - Pricing model: `Recurring`
   - Price: `$5.00 USD`
   - Billing period: `Monthly`
   - Click **Save product**
   - **Copy the Price ID** (starts with `price_...`) - This is `STRIPE_PRICE_ID_PREMIUM_100`

5. **Update Supabase Secrets** (from Step 4):
   - Set `STRIPE_PRICE_ID_PREMIUM_10` to the Standard Plan Price ID
   - Set `STRIPE_PRICE_ID_PREMIUM_100` to the Plus Plan Price ID

**Why:** Stripe needs products configured to create checkout sessions. The Price IDs link your subscription tiers to Stripe pricing.

---

### Step 6: Configure Stripe Webhook

**Action Required:**
1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to **Developers** → **Webhooks**
3. Click **Add endpoint** (or **Add endpoint** if none exist)
4. Enter endpoint URL:
   ```
   https://tzejojjfpfnarmkfbimt.supabase.co/functions/v1/stripe-webhook
   ```
5. Under **Events to send**, click **Select events**
6. Select these events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
7. Click **Add endpoint**
8. **Copy the Signing secret** (starts with `whsec_...`)
9. **Update Supabase Secret** (from Step 4):
   - Set `STRIPE_WEBHOOK_SECRET` to the copied signing secret

**Why:** Webhooks allow Stripe to notify your server when payments complete, subscriptions update, etc. This is how the system automatically updates user subscriptions.

---

### Step 7: Deploy Edge Functions

**Action Required:**
1. **Install Supabase CLI** (if not already installed):
   ```bash
   npm install -g supabase
   ```

2. **Login to Supabase:**
   ```bash
   supabase login
   ```
   - This will open a browser for authentication
   - Follow the prompts to authenticate

3. **Link your project:**
   ```bash
   supabase link --project-ref tzejojjfpfnarmkfbimt
   ```

4. **Deploy all payment functions:**
   ```bash
   # Deploy checkout session creation
   supabase functions deploy create-checkout-session
   
   # Deploy payment verification
   supabase functions deploy verify-checkout-session
   
   # Deploy webhook handler
   supabase functions deploy stripe-webhook
   
   # Deploy subscription cancellation
   supabase functions deploy cancel-subscription
   ```

5. **Verify deployment:**
   ```bash
   supabase functions list
   ```
   - Should show all 4 functions listed

**Why:** Edge Functions need to be deployed to Supabase before they can be called by your frontend.

---

### Step 8: Test the Payment Flow

**Action Required:**
1. **Start your development server:**
   ```bash
   npm run dev
   ```

2. **Test the complete flow:**
   - Open your app in a browser
   - Sign in or create an account
   - Navigate to Dashboard
   - Click "Upgrade" button for any subscription tier
   - You should be redirected to Stripe Checkout
   - **If testing with live mode:** Use a real credit card (small amount $1 or $5)
   - **If testing with test mode:** Use test card `4242 4242 4242 4242`
   - Complete the payment
   - Should redirect back to your app
   - Verify subscription tier updated in dashboard

3. **Check for errors:**
   - Browser console (F12) - Should show no errors
   - Network tab - Check API calls to Edge Functions
   - Stripe Dashboard - Should show the payment/checkout session
   - Supabase Dashboard - Check `profiles` table, `subscription_tier` should be updated

4. **Test webhook (if payment completed):**
   ```bash
   # View webhook logs
   supabase functions logs stripe-webhook
   ```
   - Should show webhook events received

**Why:** End-to-end testing ensures everything is connected correctly and payments actually work.

---

### Step 9: Monitor and Debug (Ongoing)

**Action Required - Set Up Monitoring:**
1. **Stripe Dashboard:**
   - Monitor payments under **Payments**
   - Check webhook delivery under **Developers** → **Webhooks** → Your endpoint → **Recent events**

2. **Supabase Dashboard:**
   - Monitor Edge Function logs: **Edge Functions** → Select function → **Logs**
   - Check database: **Table Editor** → `profiles` table → Verify `subscription_tier` updates

3. **Application Logs:**
   ```bash
   # View function logs
   supabase functions logs create-checkout-session
   supabase functions logs verify-checkout-session
   supabase functions logs stripe-webhook
   supabase functions logs cancel-subscription
   ```

**Why:** Monitoring helps catch issues early and debug payment problems.

---

## 🔍 Verification Checklist

Before considering the system complete, verify:

- [ ] `.env` file created with all required variables
- [ ] Database migrations applied (payment tables exist)
- [ ] `STRIPE_SECRET_KEY` set in Supabase Secrets
- [ ] `STRIPE_WEBHOOK_SECRET` set in Supabase Secrets
- [ ] `STRIPE_PRICE_ID_PREMIUM_10` set in Supabase Secrets
- [ ] `STRIPE_PRICE_ID_PREMIUM_100` set in Supabase Secrets
- [ ] Stripe products created (Standard and Plus plans)
- [ ] Stripe webhook configured with correct URL and events
- [ ] All Edge Functions deployed successfully
- [ ] Payment flow tested end-to-end
- [ ] Subscription tier updates correctly after payment
- [ ] Webhook events are being received and processed

---

## 🐛 Troubleshooting Common Issues

### Issue: "Stripe is not configured" error
**Solution:**
- Verify `.env` file exists in project root
- Check `VITE_STRIPE_PUBLISHABLE_KEY` is set correctly
- Restart dev server after creating `.env`
- Clear browser cache

### Issue: "Failed to create checkout session"
**Solution:**
- Check `STRIPE_SECRET_KEY` is set in Supabase Secrets
- Verify Edge Function is deployed: `supabase functions list`
- Check function logs: `supabase functions logs create-checkout-session`
- Verify Stripe secret key is correct and active

### Issue: "Webhook verification failed"
**Solution:**
- Verify `STRIPE_WEBHOOK_SECRET` matches Stripe Dashboard
- Check webhook URL is correct: `https://tzejojjfpfnarmkfbimt.supabase.co/functions/v1/stripe-webhook`
- Verify webhook events are selected correctly
- Check function logs: `supabase functions logs stripe-webhook`

### Issue: "Payment completed but subscription not updated"
**Solution:**
- Check webhook is receiving events in Stripe Dashboard
- Verify `stripe-webhook` function is deployed
- Check database RLS policies allow updates
- Review Edge Function logs for errors
- Manually trigger verification via `verify-checkout-session` function

### Issue: "Missing price ID for tier"
**Solution:**
- Verify products created in Stripe Dashboard
- Check Price IDs are set in Supabase Secrets
- Ensure Price IDs match exactly (no extra spaces)
- Verify tier names match: `premium_10` and `premium_100`

---

## 📚 Related Documentation

- `PAYMENT_SETUP_COMPLETE.md` - Detailed setup guide
- `PAYMENT_SYSTEM_CONFIGURATION_SUMMARY.md` - Quick reference
- `IMPLEMENTATION_COMPLETE.md` - Implementation status
- `supabase/functions/README.md` - Edge Functions documentation

---

## 🎯 Summary

**Completed:** Code implementation, database schema design, security setup

**Remaining:** 
1. Create `.env` file (5 minutes)
2. Verify/run database migrations (10 minutes)
3. Get Stripe credentials (5 minutes)
4. Set Supabase Secrets (10 minutes)
5. Create Stripe products (5 minutes)
6. Configure webhook (10 minutes)
7. Deploy Edge Functions (10 minutes)
8. Test payment flow (15 minutes)

**Total Estimated Time:** ~70 minutes

---

**Last Updated:** January 2025  
**Status:** ✅ Code Complete | ⚠️ Configuration Required

