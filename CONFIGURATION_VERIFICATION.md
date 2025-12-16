# Payment System Configuration Verification Guide

## ✅ Step 1: Stripe Key Added to .env

**Status:** ✅ **COMPLETE**

The Stripe publishable key has been added to your `.env` file:
```
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_51SefhhQj0QtYmcVfs71Rp2GmkZHRaxRoJn1sEErEu0h9CudkXVhE2ILSxVKfIp40ert3g862FJjBGS3CkAn1T2i800YhfEasNG
```

**Next:** Restart your dev server (`npm run dev`) for the change to take effect.

---

## ⚠️ Step 2: Verify Supabase Secrets

**Action Required:** Manual verification in Supabase Dashboard

### Required Secrets:
1. `STRIPE_SECRET_KEY` - Your Stripe secret key (starts with `sk_live_`)
2. `STRIPE_WEBHOOK_SECRET` - Webhook signing secret (starts with `whsec_`)
3. `STRIPE_PRICE_ID_PREMIUM_10` - Price ID for Standard plan ($1/month)
4. `STRIPE_PRICE_ID_PREMIUM_100` - Price ID for Plus plan ($5/month)

### Verification Steps:
1. Go to: https://supabase.com/dashboard
2. Select your project: **payxoaijlkvosfivrzqt** (or verify correct project)
3. Navigate to: **Project Settings** → **Edge Functions** → **Secrets**
4. Verify all 4 secrets are listed and have values

### If Missing, Set via CLI:
```bash
supabase login
supabase link --project-ref payxoaijlkvosfivrzqt
supabase secrets set STRIPE_SECRET_KEY=sk_live_...
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_100=price_...
```

---

## ⚠️ Step 3: Verify Edge Functions Deployment

### Check Deployment Status:
```bash
supabase login
supabase link --project-ref payxoaijlkvosfivrzqt
supabase functions list
```

### Expected Output:
Should show these 4 functions:
- `create-checkout-session`
- `verify-checkout-session`
- `stripe-webhook`
- `cancel-subscription`

### If Missing, Deploy:
```bash
supabase functions deploy create-checkout-session
supabase functions deploy verify-checkout-session
supabase functions deploy stripe-webhook
supabase functions deploy cancel-subscription
```

### Check Function Logs:
```bash
supabase functions logs create-checkout-session --limit 10
supabase functions logs stripe-webhook --limit 10
```

---

## ⚠️ Step 4: Verify Stripe Products

**Action Required:** Manual verification in Stripe Dashboard

### Required Products:
1. **Standard Plan**
   - Price: $1.00/month
   - Type: Recurring
   - Billing: Monthly
   - **Copy the Price ID** (starts with `price_`)

2. **Plus Plan**
   - Price: $5.00/month
   - Type: Recurring
   - Billing: Monthly
   - **Copy the Price ID** (starts with `price_`)

### Verification Steps:
1. Go to: https://dashboard.stripe.com/products
2. Ensure you're in **Live mode** (toggle in top right)
3. Verify both products exist
4. Click on each product to get the Price ID
5. Verify Price IDs match what's set in Supabase Secrets

### If Missing, Create:
1. Click **"Add product"**
2. Fill in details for Standard Plan ($1/month)
3. Save and copy Price ID
4. Repeat for Plus Plan ($5/month)
5. Set Price IDs in Supabase Secrets (Step 2)

---

## ⚠️ Step 5: Verify Stripe Webhook

**Action Required:** Manual verification in Stripe Dashboard

### Required Configuration:
- **Endpoint URL:** `https://payxoaijlkvosfivrzqt.supabase.co/functions/v1/stripe-webhook`
- **Events to Listen:**
  - `checkout.session.completed`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.payment_succeeded`
  - `invoice.payment_failed`

### Verification Steps:
1. Go to: https://dashboard.stripe.com/webhooks
2. Ensure you're in **Live mode**
3. Look for endpoint: `https://payxoaijlkvosfivrzqt.supabase.co/functions/v1/stripe-webhook`
4. Verify all 5 events are selected
5. Click on the webhook to view details
6. **Copy the Signing secret** (starts with `whsec_`)
7. Verify it matches `STRIPE_WEBHOOK_SECRET` in Supabase Secrets

### If Missing, Create:
1. Click **"Add endpoint"**
2. Enter URL: `https://payxoaijlkvosfivrzqt.supabase.co/functions/v1/stripe-webhook`
3. Click **"Select events"**
4. Select the 5 events listed above
5. Click **"Add endpoint"**
6. Copy the **Signing secret**
7. Set as `STRIPE_WEBHOOK_SECRET` in Supabase Secrets

### Test Webhook:
1. In Stripe Dashboard → Webhooks → Your endpoint
2. Click **"Send test webhook"**
3. Select event: `checkout.session.completed`
4. Check Edge Function logs: `supabase functions logs stripe-webhook`

---

## ⚠️ Step 6: Project ID Verification

**Issue Found:** Project ID mismatch

- **Documentation references:** `tzejojjfpfnarmkfbimt`
- **Your .env file has:** `payxoaijlkvosfivrzqt`

### Action Required:
1. Verify which project is correct:
   - Check Supabase Dashboard for your active project
   - Verify the project URL matches your `.env` file
2. If `payxoaijlkvosfivrzqt` is correct:
   - Update all documentation to use this project ID
   - Update webhook URL in Stripe to use this project ID
3. If `tzejojjfpfnarmkfbimt` is correct:
   - Update `.env` file to use this project ID
   - Update all references accordingly

### Current Configuration:
Based on your `.env` file, use: **payxoaijlkvosfivrzqt**

**Webhook URL should be:**
```
https://payxoaijlkvosfivrzqt.supabase.co/functions/v1/stripe-webhook
```

---

## 🧪 Step 7: End-to-End Payment Flow Test

### Prerequisites:
- ✅ All above steps completed
- ✅ Dev server running
- ✅ User account created
- ⚠️ **Recommendation:** Use Stripe **Test Mode** for initial testing

### Test Steps:

#### 1. Start Dev Server
```bash
npm run dev
```

#### 2. Test Checkout Flow
1. Open browser: http://localhost:5173
2. Sign in to your account
3. Navigate to Dashboard
4. Click **"Upgrade"** button for any tier (Standard, Plus, or Forever)
5. Should redirect to `/payment?tier=premium_10` (or selected tier)
6. Review order summary
7. Click **"Continue to Secure Checkout"**
8. Should redirect to Stripe Checkout page

#### 3. Complete Payment (Test Mode)
- **Test Card:** `4242 4242 4242 4242`
- **Expiry:** Any future date (e.g., 12/25)
- **CVC:** Any 3 digits (e.g., 123)
- **ZIP:** Any 5 digits (e.g., 12345)
- Click **"Pay"**

#### 4. Verify Success
1. Should redirect back to `/payment?session_id=cs_...&tier=premium_10`
2. Should show "Payment Successful!" message
3. Should redirect to Dashboard after 2 seconds
4. Verify subscription tier updated in Dashboard
5. Check Edge Function logs for successful processing

#### 5. Test Cancel Flow
1. Click "Upgrade" again
2. Click "Cancel" in Stripe Checkout
3. Should redirect to `/payment?canceled=true&tier=premium_10`
4. Should show cancel message

#### 6. Verify Webhook Processing
```bash
supabase functions logs stripe-webhook --limit 20
```
- Should show webhook events received
- Should show successful processing
- Check for any errors

#### 7. Test Subscription Cancellation
1. Go to Settings page (if cancellation UI exists)
2. Click "Cancel Subscription"
3. Verify subscription canceled at period end
4. Check Edge Function logs

### Expected Results:
- ✅ Checkout session created successfully
- ✅ Redirect to Stripe Checkout works
- ✅ Payment processing works
- ✅ Redirect back to app works
- ✅ Subscription tier updates in database
- ✅ Webhook events received and processed
- ✅ No errors in browser console
- ✅ No errors in Edge Function logs

### Troubleshooting:
- **"Stripe is not configured" error:** Restart dev server after adding .env key
- **"Failed to create checkout session":** Check Supabase Secrets and Edge Function deployment
- **"Webhook verification failed":** Verify webhook secret matches Stripe Dashboard
- **Payment succeeds but tier not updated:** Check webhook logs and database permissions

---

## 📋 Verification Checklist

Before considering the system ready:

- [ ] Stripe key added to `.env` ✅
- [ ] Dev server restarted after .env change
- [ ] All 4 Supabase Secrets set
- [ ] All 4 Edge Functions deployed
- [ ] Stripe Products created (Standard & Plus)
- [ ] Stripe Webhook configured with correct URL
- [ ] Webhook events selected (5 events)
- [ ] Webhook secret matches Supabase Secret
- [ ] Project ID verified (payxoaijlkvosfivrzqt vs tzejojjfpfnarmkfbimt)
- [ ] End-to-end payment flow tested
- [ ] Webhook processing verified
- [ ] No errors in logs

---

## 🎯 Quick Commands Reference

```bash
# Check Supabase CLI
supabase --version

# Login and link project
supabase login
supabase link --project-ref payxoaijlkvosfivrzqt

# List functions
supabase functions list

# Deploy functions
supabase functions deploy create-checkout-session
supabase functions deploy verify-checkout-session
supabase functions deploy stripe-webhook
supabase functions deploy cancel-subscription

# Check logs
supabase functions logs create-checkout-session --limit 10
supabase functions logs stripe-webhook --limit 20

# List secrets (if supported)
supabase secrets list
```

---

**Last Updated:** January 2025  
**Status:** Configuration in progress

