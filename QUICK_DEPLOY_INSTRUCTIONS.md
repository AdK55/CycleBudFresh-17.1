# Quick Deploy Instructions - Fix Payment Error

**Current Error:** "Unable to connect to payment service. This usually means the Edge Function is not deployed."

**Your Project ID:** `tzejojjfpfnarmkfbimt`

---

## 🚀 Quick Fix (5 Steps)

### Step 1: Install Supabase CLI

**Windows (PowerShell):**
```powershell
# Using npm (recommended)
npm install -g supabase

# Or using Scoop
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase
```

**Mac/Linux:**
```bash
brew install supabase/tap/supabase
```

### Step 2: Login

```bash
supabase login
```

This opens a browser - sign in with your Supabase account.

### Step 3: Link Project

```bash
supabase link --project-ref tzejojjfpfnarmkfbimt
```

### Step 4: Deploy Function

```bash
supabase functions deploy create-checkout-session
```

### Step 5: Set Secrets (Required!)

You need Stripe keys. Get them from [Stripe Dashboard](https://dashboard.stripe.com):

```bash
# Set Stripe Secret Key (get from https://dashboard.stripe.com/apikeys)
supabase secrets set STRIPE_SECRET_KEY=sk_test_...

# Set Price IDs (get from https://dashboard.stripe.com/products)
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_30=price_...
```

**Or set via Dashboard:**
1. Go to [Supabase Dashboard](https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt)
2. Settings > Edge Functions > Secrets
3. Add the secrets manually

---

## ✅ Verify It Works

1. **Check deployment:**
   ```bash
   supabase functions list
   ```
   Should show `create-checkout-session`

2. **Refresh browser** and click "Continue to Secure Checkout"
3. **Should redirect to Stripe Checkout** (not show error!)

---

## 🔍 If You Don't Have Stripe Keys Yet

### Get Test Keys (for development):

1. **Sign up for Stripe:** https://dashboard.stripe.com/register
2. **Get API Key:**
   - Go to [API Keys](https://dashboard.stripe.com/test/apikeys)
   - Copy "Secret key" (starts with `sk_test_`)
3. **Create Products:**
   - Go to [Products](https://dashboard.stripe.com/test/products)
   - Create "Standard Plan" - $1/month recurring
   - Create "Plus Plan" - $5/month recurring
   - Copy the Price IDs (start with `price_`)

---

## 📝 Alternative: Deploy via Dashboard

If CLI doesn't work, you can deploy via Supabase Dashboard:

1. Go to [Supabase Dashboard](https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt)
2. Navigate to **Edge Functions**
3. Click **"Create a new function"**
4. Name: `create-checkout-session`
5. Copy the code from `supabase/functions/create-checkout-session/index.ts`
6. Paste and deploy
7. Set secrets in the function settings

---

**After deployment, the payment will work!** 🎉


