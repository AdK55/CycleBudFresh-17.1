# 🚨 Critical Fixes for Supabase Deployment

## ⚠️ CRITICAL ISSUE #1: Function Name Mismatch

**Problem:** Your function is named `smart-responder` but your app calls `create-checkout-session`

**Impact:** The app will get 404 errors because it's looking for the wrong function name!

**Fix Options:**

### Option A: Rename the Function (RECOMMENDED)
1. In Supabase Dashboard, go to the function settings
2. Rename `smart-responder` to `create-checkout-session`
3. Save and redeploy

### Option B: Delete and Recreate
1. Delete the `smart-responder` function
2. Create a NEW function named exactly: `create-checkout-session`
3. Copy the code from `supabase/functions/create-checkout-session/index.ts`
4. Deploy

---

## ⚠️ CRITICAL ISSUE #2: Code Errors

The red squiggly lines indicate syntax errors. Make sure your code matches this EXACTLY:

### Correct Code (First 25 lines):

```typescript
// Supabase Edge Function: Create Stripe Checkout Session
// Deploy: supabase functions deploy create-checkout-session

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Validate required environment variables
const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!stripeSecretKey) {
  throw new Error("STRIPE_SECRET_KEY is not set");
}
if (!supabaseUrl) {
  throw new Error("SUPABASE_URL is not set");
}
if (!supabaseServiceKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
}

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2023-10-16",
});
```

**Key Points:**
- ✅ Line 10: `const supabaseUrl = Deno.env.get(...)` - Has `=` sign
- ✅ Line 11: `const supabaseServiceKey = Deno.env.get(...)` - Has `=` sign  
- ✅ Line 23: `const stripe = new Stripe(...)` - Has `=` sign
- ✅ All imports use correct URLs
- ✅ All variable declarations use `const` and `=`

---

## ✅ Step-by-Step Fix Instructions

### Step 1: Fix Function Name

1. **Go to Functions List:**
   - https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions

2. **Either:**
   - **Option A:** Click on `smart-responder` → Settings → Rename to `create-checkout-session`
   - **Option B:** Delete `smart-responder` and create new function `create-checkout-session`

### Step 2: Fix Code

1. **Open the correct file in your editor:**
   - `supabase/functions/create-checkout-session/index.ts`

2. **Select ALL code** (Ctrl+A)

3. **Copy** (Ctrl+C)

4. **In Supabase Dashboard:**
   - Go to the function (should be named `create-checkout-session`)
   - Click "Code" tab
   - **Delete ALL existing code**
   - **Paste** the new code (Ctrl+V)

5. **Verify:**
   - No red squiggly lines
   - Code looks correct
   - All 242 lines are present

### Step 3: Deploy

1. Click **"Deploy"** button
2. Wait for "Deployment successful"
3. Check function shows "Active" status

### Step 4: Verify Secrets

Go to: https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/settings/functions

Verify these secrets exist:
- ✅ `STRIPE_SECRET_KEY`
- ✅ `STRIPE_PRICE_ID_PREMIUM_10`
- ✅ `STRIPE_PRICE_ID_PREMIUM_30`
- ✅ `STRIPE_WEBHOOK_SECRET`
- ✅ `SUPABASE_URL` (auto-injected)
- ✅ `SUPABASE_SERVICE_ROLE_KEY` (auto-injected)

### Step 5: Test

```powershell
.\test-edge-function.ps1
```

Should show:
- ✅ "SUCCESS: Edge Function EXISTS (401)" 
- ❌ NOT "ERROR: Edge Function NOT FOUND (404)"

---

## 🔍 Common Code Errors to Check

### Error: Missing `=` sign
```typescript
// ❌ WRONG:
const supabaseUrl Deno.env.get("SUPABASE_URL");

// ✅ CORRECT:
const supabaseUrl = Deno.env.get("SUPABASE_URL");
```

### Error: Wrong import URL
```typescript
// ❌ WRONG:
import Stripe from "stripe";

// ✅ CORRECT:
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
```

### Error: Missing type annotation
```typescript
// ❌ WRONG:
const stripe = Stripe(stripeSecretKey);

// ✅ CORRECT:
const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2023-10-16",
});
```

---

## 📋 Verification Checklist

Before testing, verify:

- [ ] Function is named exactly: `create-checkout-session` (NOT `smart-responder`)
- [ ] All code copied from `supabase/functions/create-checkout-session/index.ts`
- [ ] No red squiggly lines in Supabase editor
- [ ] Code has 242 lines total
- [ ] Function shows "Active" status after deployment
- [ ] All secrets are set in Supabase Dashboard
- [ ] Ran `.\test-edge-function.ps1` - shows 401 (not 404)

---

## 🆘 If Still Having Issues

1. **Check Function Logs:**
   - Go to: https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions/create-checkout-session/logs
   - Look for error messages

2. **Verify Function Name:**
   - The URL should be: `https://payxoaijlkvosfivrzqt.supabase.co/functions/v1/create-checkout-session`
   - NOT: `.../functions/v1/smart-responder`

3. **Check Browser Console (F12):**
   - Look for 404 errors
   - Check Network tab for failed requests
   - Verify the function URL being called

---

## 🎯 Most Important Fix

**The function MUST be named `create-checkout-session`** - this is what your app is calling!

Your app code calls:
```typescript
const functionUrl = `${supabaseUrl}/functions/v1/create-checkout-session`;
```

So the function name in Supabase MUST match exactly!
