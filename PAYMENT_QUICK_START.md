# Payment System Quick Start Guide - Stripe

## 🚀 Quick Setup Checklist

### 1. Environment Variables (Client-Side)

Create or update `.env` file in project root:

```bash
# Required
VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

**⚠️ Important:** 
- Use `pk_test_...` for test mode, `pk_live_...` for production
- Restart dev server after updating `.env` file

### 2. Supabase Secrets (Server-Side)

Go to **Supabase Dashboard** → **Project Settings** → **Edge Functions** → **Secrets**:

```bash
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_webhook_signing_secret
STRIPE_PRICE_ID_PREMIUM_10=your_price_id_for_standard_plan
STRIPE_PRICE_ID_PREMIUM_100=your_price_id_for_plus_plan
```

### 3. Deploy Edge Functions

```bash
# Deploy payment functions
supabase functions deploy create-checkout-session
supabase functions deploy verify-checkout-session
supabase functions deploy stripe-webhook
supabase functions deploy cancel-subscription
```

---

## 🧪 Testing the Payment Page

### Step 1: Start Development Server

```bash
npm run dev
```

### Step 2: Navigate to Payment Page

1. Sign in to the app
2. Go to Dashboard
3. Click "Upgrade" button for any tier
4. You should be redirected to `/payment?tier=premium_10` or `/payment?tier=premium_100`

### Step 3: Test Payment Flow (Test Mode)

1. Click "Continue to Payment" button
2. You'll be redirected to Stripe Checkout
3. Use Stripe test card: `4242 4242 4242 4242`
4. Any future expiry date, any CVC
5. Complete payment
6. Verify success message appears
7. Check subscription tier updated in dashboard

---

## 🔍 Debugging

### Common Issues

#### Issue: "Stripe is not configured"
**Solution:**
1. Check `.env` file exists in project root
2. Verify `VITE_STRIPE_PUBLISHABLE_KEY` is set
3. Restart dev server: `npm run dev`
4. Clear browser cache

#### Issue: "Failed to create checkout session"
**Solution:**
1. Check Supabase Edge Function logs
2. Verify `STRIPE_SECRET_KEY` is set in Supabase Secrets
3. Verify `STRIPE_PRICE_ID_PREMIUM_10` and `STRIPE_PRICE_ID_PREMIUM_100` are set
4. Check Edge Functions are deployed: `supabase functions list`

#### Issue: Payment completes but subscription not updated
**Solution:**
1. Check Edge Function logs in Supabase Dashboard
2. Verify webhook is configured in Stripe Dashboard
3. Check webhook events in Stripe Dashboard
4. Verify `STRIPE_WEBHOOK_SECRET` is set correctly
5. Try manual refresh: Go to Settings → Check subscription tier

---

## 📋 Testing Checklist

- [ ] Payment page loads without errors
- [ ] "Continue to Payment" button works
- [ ] Redirects to Stripe Checkout
- [ ] Payment can be completed with test card
- [ ] Success message appears after payment
- [ ] Subscription tier updates in database
- [ ] User can access premium features
- [ ] Error messages display correctly
- [ ] Cancel button works

---

## 🔒 Security Checklist

- [ ] `STRIPE_SECRET_KEY` is in Supabase Secrets (NOT in `.env`)
- [ ] `STRIPE_WEBHOOK_SECRET` is in Supabase Secrets
- [ ] Publishable key is in `.env` (safe for client-side)
- [ ] Edge Functions require authentication
- [ ] Rate limiting is enabled
- [ ] Payment amounts validated server-side
- [ ] Webhook signature verification enabled

---

## 📞 Support

If you encounter issues:

1. Check browser console for errors
2. Check Supabase Edge Function logs
3. Check Stripe Dashboard for webhook events
4. Review `STRIPE_MIGRATION_COMPLETE.md` for detailed setup
5. Verify all environment variables are set correctly

---

**Last Updated:** January 2025  
**Status:** ✅ Stripe integration complete, ready for testing
