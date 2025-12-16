# Quick Fix: Payment Error

**Error:** "Unable to connect to payment service"

**Fix:** Deploy the Edge Function to Supabase

---

## Fastest Solution (5 minutes)

### 1. Open Supabase Dashboard
https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/functions

### 2. Create Function
- Click **"Create a new function"**
- Name: `create-checkout-session`
- Click **"Create function"**

### 3. Copy & Paste Code
- Open: `supabase/functions/create-checkout-session/index.ts`
- Copy **ALL** code
- Paste into Supabase editor
- Click **"Deploy"**

### 4. Set Secrets
Go to: https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/settings/functions

Add 3 secrets:
- `STRIPE_SECRET_KEY` = `sk_test_...` (from Stripe Dashboard)
- `STRIPE_PRICE_ID_PREMIUM_10` = `price_...` (from Stripe Products)
- `STRIPE_PRICE_ID_PREMIUM_30` = `price_...` (from Stripe Products)

### 5. Test
- Refresh your app
- Click "Continue to Secure Checkout"
- Should redirect to Stripe! ✅

---

## Get Stripe Keys

**Secret Key:**
https://dashboard.stripe.com/test/apikeys

**Price IDs:**
https://dashboard.stripe.com/test/products
(Create products if needed)

---

**That's it!** See `DEPLOY_VIA_DASHBOARD.md` for detailed steps.

