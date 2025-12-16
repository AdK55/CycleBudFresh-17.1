# Payment System Issues - Fix Guide

## 🔧 Issues to Fix

### 1. ⚠️ Missing Stripe Publishable Key in .env
**Status:** NEEDS FIXING  
**Priority:** HIGH

**Action Required:**
1. Check if `.env` file exists
2. Add `VITE_STRIPE_PUBLISHABLE_KEY` if missing
3. Use the key from documentation: `pk_live_51SefhhQj0QtYmcVfs71Rp2GmkZHRaxRoJn1sEErEu0h9CudkXVhE2ILSxVKfIp40ert3g862FJjBGS3CkAn1T2i800YhfEasNG`

### 2. ⚠️ Server-Side Secrets Not Verified
**Status:** NEEDS VERIFICATION  
**Priority:** HIGH

**Required Secrets (Set in Supabase Dashboard):**
- `STRIPE_SECRET_KEY` - Stripe secret key (sk_live_...)
- `STRIPE_WEBHOOK_SECRET` - Webhook signing secret (whsec_...)
- `STRIPE_PRICE_ID_PREMIUM_10` - Standard plan price ID (price_...)
- `STRIPE_PRICE_ID_PREMIUM_30` - Plus plan price ID (price_...)

**How to Verify:**
1. Go to Supabase Dashboard → Project Settings → Edge Functions → Secrets
2. Check if all 4 secrets are set
3. Or use CLI: `supabase secrets list`

### 3. ⚠️ Edge Functions Deployment Status Unknown
**Status:** NEEDS VERIFICATION  
**Priority:** HIGH

**Required Edge Functions:**
- `create-checkout-session`
- `verify-checkout-session`
- `stripe-webhook`
- `cancel-subscription`

**How to Verify:**
```bash
supabase functions list
```

**How to Deploy:**
```bash
supabase login
supabase link --project-ref tzejojjfpfnarmkfbimt
supabase functions deploy create-checkout-session
supabase functions deploy verify-checkout-session
supabase functions deploy stripe-webhook
supabase functions deploy cancel-subscription
```

### 4. ⚠️ Stripe Products/Webhook Not Verified
**Status:** NEEDS VERIFICATION  
**Priority:** HIGH

**Required Stripe Setup:**
1. **Products & Prices:**
   - Standard Plan: $1/month → Get Price ID
   - Plus Plan: $5/month → Get Price ID
   - Forever Plan: $69 one-time → Get Price ID (if needed)

2. **Webhook Configuration:**
   - URL: `https://tzejojjfpfnarmkfbimt.supabase.co/functions/v1/stripe-webhook`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Get webhook secret (whsec_...)

## 🚀 Quick Fix Script

Run these commands to fix issues:

### Step 1: Fix .env File
```powershell
# Check current .env
Get-Content .env

# Add Stripe key if missing (run in PowerShell)
$stripeKey = "VITE_STRIPE_PUBLISHABLE_KEY=pk_live_51SefhhQj0QtYmcVfs71Rp2GmkZHRaxRoJn1sEErEu0h9CudkXVhE2ILSxVKfIp40ert3g862FJjBGS3CkAn1T2i800YhfEasNG"
if (-not (Get-Content .env | Select-String "VITE_STRIPE_PUBLISHABLE_KEY")) {
    Add-Content .env "`n$stripeKey"
}
```

### Step 2: Verify Supabase Secrets
```bash
supabase secrets list
```

### Step 3: Deploy Edge Functions
```bash
supabase functions deploy create-checkout-session
supabase functions deploy verify-checkout-session
supabase functions deploy stripe-webhook
supabase functions deploy cancel-subscription
```

### Step 4: Verify Stripe Setup
1. Check Stripe Dashboard for products
2. Check Stripe Dashboard for webhook configuration
3. Verify webhook secret matches Supabase secret

## ✅ Verification Checklist

- [ ] `.env` file has `VITE_STRIPE_PUBLISHABLE_KEY`
- [ ] All 4 Supabase secrets are set
- [ ] All 4 Edge Functions are deployed
- [ ] Stripe products exist with correct prices
- [ ] Stripe webhook is configured
- [ ] Webhook secret matches Supabase secret

## 📝 Notes

- The `.env` file is in `.gitignore` (safe)
- Server-side secrets are in Supabase Dashboard (secure)
- Edge Functions must be deployed to work
- Stripe webhook must be configured for payment verification

