# Payment Error Fix - Complete Solution

**Error:** "Unable to connect to payment service. This usually means the Edge Function is not deployed."

**Root Cause:** The `create-checkout-session` Edge Function is not deployed to Supabase.

**Status:** 🔧 **FIXING**

---

## Problem Identification

### Error Analysis

The error message indicates:
- ✅ **Frontend code is working correctly**
- ✅ **Error handling is functioning properly**
- ❌ **Edge Function is not deployed to Supabase**

### What's Happening

1. User clicks "Continue to Secure Checkout"
2. Frontend calls: `https://[project].supabase.co/functions/v1/create-checkout-session`
3. Request fails with 404 or network error
4. Error message is displayed correctly

---

## Solutions (Choose One)

### Solution 1: Deploy via Supabase Dashboard (Easiest) ⭐ RECOMMENDED

**No CLI required!**

1. **Go to Supabase Dashboard:**
   - https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt

2. **Navigate to Edge Functions:**
   - Click **"Edge Functions"** in the left sidebar
   - Or go to: https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/functions

3. **Create New Function:**
   - Click **"Create a new function"** or **"New Function"**
   - Name: `create-checkout-session`

4. **Copy Function Code:**
   - Open `supabase/functions/create-checkout-session/index.ts` in your editor
   - Copy the entire file contents
   - Paste into the Supabase Dashboard editor

5. **Deploy:**
   - Click **"Deploy"** button

6. **Set Secrets:**
   - Go to **Settings** > **Edge Functions** > **Secrets**
   - Add these secrets:
     - `STRIPE_SECRET_KEY` = `sk_test_...` (from Stripe Dashboard)
     - `STRIPE_PRICE_ID_PREMIUM_10` = `price_...` (from Stripe Products)
     - `STRIPE_PRICE_ID_PREMIUM_30` = `price_...` (from Stripe Products)

7. **Test:**
   - Refresh your app
   - Click "Continue to Secure Checkout"
   - Should redirect to Stripe Checkout!

---

### Solution 2: Install Supabase CLI (Alternative)

**Windows (PowerShell):**

```powershell
# Option A: Using Scoop
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# Option B: Using winget
winget install Supabase.CLI

# Option C: Download binary
# Go to: https://github.com/supabase/cli/releases
# Download supabase_windows_amd64.zip
# Extract and add to PATH
```

**Mac/Linux:**
```bash
brew install supabase/tap/supabase
```

**Then deploy:**
```bash
supabase login
supabase link --project-ref tzejojjfpfnarmkfbimt
supabase functions deploy create-checkout-session
```

---

## Required Stripe Configuration

### Get Stripe Keys

1. **Stripe Secret Key:**
   - Go to: https://dashboard.stripe.com/test/apikeys
   - Copy "Secret key" (starts with `sk_test_`)

2. **Stripe Price IDs:**
   - Go to: https://dashboard.stripe.com/test/products
   - Create products if needed:
     - **Standard Plan**: $1/month recurring
     - **Plus Plan**: $5/month recurring
   - Copy Price IDs (start with `price_`)

### Set Secrets in Supabase

**Via Dashboard:**
1. Go to: https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/settings/functions
2. Scroll to "Secrets"
3. Add:
   - `STRIPE_SECRET_KEY`
   - `STRIPE_PRICE_ID_PREMIUM_10`
   - `STRIPE_PRICE_ID_PREMIUM_30`

**Via CLI (if installed):**
```bash
supabase secrets set STRIPE_SECRET_KEY=sk_test_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_30=price_...
```

---

## Verification Steps

### After Deployment:

1. **Check Function Exists:**
   - Go to Supabase Dashboard > Edge Functions
   - Should see `create-checkout-session` in the list

2. **Test in Browser:**
   - Refresh your app
   - Click "Continue to Secure Checkout"
   - Check browser console (F12):
     - Should see: "Response received: { status: 200, ... }"
     - Should redirect to Stripe Checkout

3. **Check Function Logs:**
   - Supabase Dashboard > Edge Functions > `create-checkout-session` > Logs
   - Should see request logs when you click the button

---

## Troubleshooting

### Still Getting Error After Deployment?

1. **Check Function Logs:**
   - Supabase Dashboard > Edge Functions > Logs
   - Look for errors

2. **Verify Secrets:**
   - Make sure all 3 secrets are set
   - Check they're correct (no typos)

3. **Check Browser Console:**
   - Open DevTools (F12)
   - Look for specific error messages
   - Check Network tab for request status

4. **Verify Function URL:**
   - Console should show: `https://tzejojjfpfnarmkfbimt.supabase.co/functions/v1/create-checkout-session`
   - Should NOT contain `github.com`

---

## Quick Checklist

- [ ] Edge Function `create-checkout-session` deployed
- [ ] Secret `STRIPE_SECRET_KEY` set
- [ ] Secret `STRIPE_PRICE_ID_PREMIUM_10` set
- [ ] Secret `STRIPE_PRICE_ID_PREMIUM_30` set
- [ ] Function appears in Supabase Dashboard
- [ ] Tested payment button - redirects to Stripe

---

## Expected Behavior After Fix

1. User clicks "Continue to Secure Checkout"
2. Console shows: "Response received: { status: 200, ... }"
3. Console shows: "Redirecting to Stripe Checkout: https://checkout.stripe.com/..."
4. Browser redirects to Stripe Checkout page
5. User can complete payment

---

**Recommended Next Step:** Use Solution 1 (Supabase Dashboard) - it's the easiest and doesn't require CLI installation!

