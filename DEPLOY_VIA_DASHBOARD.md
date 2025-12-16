# Deploy Edge Function via Supabase Dashboard

**Quick Guide - No CLI Required!**

---

## Step-by-Step Instructions

### Step 1: Open Supabase Dashboard

Go to: https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions

### Step 2: Create New Function

1. Click **"Create a new function"** or **"New Function"** button
2. Function name: `create-checkout-session`
3. Click **"Create function"**

### Step 3: Copy Function Code

1. Open the file: `supabase/functions/create-checkout-session/index.ts`
2. Copy **ALL** the code from that file
3. Paste it into the Supabase Dashboard editor

### Step 4: Deploy

1. Click **"Deploy"** button
2. Wait for deployment to complete
3. You should see a success message

### Step 5: Set Secrets

1. Go to: https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/settings/functions
2. Scroll to **"Secrets"** section
3. Click **"Add new secret"** for each:

   **Secret 1:**
   - Name: `STRIPE_SECRET_KEY`
   - Value: `sk_test_...` (from Stripe Dashboard)

   **Secret 2:**
   - Name: `STRIPE_PRICE_ID_PREMIUM_10`
   - Value: `price_...` (from Stripe Products)

   **Secret 3:**
   - Name: `STRIPE_PRICE_ID_PREMIUM_30`
   - Value: `price_...` (from Stripe Products)

### Step 6: Test

1. Go back to your app
2. Refresh the page
3. Click "Continue to Secure Checkout"
4. Should redirect to Stripe Checkout! ✅

---

## Get Stripe Keys

### Stripe Secret Key:
1. Go to: https://dashboard.stripe.com/test/apikeys
2. Copy "Secret key" (starts with `sk_test_`)

### Stripe Price IDs:
1. Go to: https://dashboard.stripe.com/test/products
2. Create products if needed:
   - **Standard Plan**: $1/month recurring
   - **Plus Plan**: $5/month recurring
3. Copy the Price IDs (start with `price_`)

---

## Verify Deployment

1. Go to: https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions
2. Should see `create-checkout-session` in the list
3. Click on it to see logs and details

---

**That's it! The payment should work after this.**

