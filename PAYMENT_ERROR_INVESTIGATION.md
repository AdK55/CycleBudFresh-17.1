# Payment Error Investigation & Solutions

## 🔍 Problem Summary

**Error Message:** "Unable to connect to payment service. This usually means the Edge Function is not deployed."

**Root Cause Analysis:**
Based on the diagnostic script and code review, the most likely causes are:

1. **Edge Function Not Deployed** (Most Likely)
   - The `create-checkout-session` function may not be deployed to Supabase
   - Secrets are configured, but the function itself is missing

2. **Project ID Mismatch**
   - Your `.env` file shows project ID: `payxoaijlkvosfivrzqt`
   - Documentation references: `tzejojjfpfnarmkfbimt`
   - Make sure you're deploying to the correct project

3. **Environment Variable Issues**
   - `.env` file may have quotes around values (causing URL parsing issues)
   - Missing or incorrect `VITE_SUPABASE_URL`

---

## ✅ Solutions (In Order of Likelihood)

### Solution 1: Deploy the Edge Function ⭐ MOST LIKELY FIX

**The function exists in your codebase but may not be deployed to Supabase.**

#### Step-by-Step Deployment:

1. **Go to Supabase Dashboard:**
   ```
   https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions
   ```

2. **Check if function exists:**
   - Look for `create-checkout-session` in the functions list
   - If it's NOT there → proceed to deploy
   - If it IS there → check if it's "Active" and recently deployed

3. **Create/Deploy the function:**
   - Click **"Create a new function"** or **"New Function"**
   - Name: `create-checkout-session`
   - Copy ALL code from: `supabase/functions/create-checkout-session/index.ts`
   - Paste into the editor
   - Click **"Deploy"**

4. **Verify deployment:**
   - Function should show "Active" status
   - Check "Last deployed" timestamp

5. **Test the function:**
   - Run: `.\test-edge-function.ps1`
   - Should return 401 (not 404) if function exists

---

### Solution 2: Fix Environment Variables

**Check your `.env` file:**

1. **Open `.env` file** (in project root)

2. **Verify format (no quotes around values):**
   ```bash
   # ✅ CORRECT:
   VITE_SUPABASE_URL=https://payxoaijlkvosfivrzqt.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   
   # ❌ WRONG (with quotes):
   VITE_SUPABASE_URL="https://payxoaijlkvosfivrzqt.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
   ```

3. **Remove quotes if present**

4. **Restart dev server:**
   ```powershell
   # Stop current server (Ctrl+C)
   npm run dev
   ```

---

### Solution 3: Verify Secrets Are Set Correctly

**Your secrets are configured, but verify they're correct:**

1. **Go to Secrets page:**
   ```
   https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/settings/functions
   ```

2. **Verify these secrets exist:**
   - ✅ `STRIPE_SECRET_KEY` (should start with `sk_test_` or `sk_live_`)
   - ✅ `STRIPE_PRICE_ID_PREMIUM_10` (should start with `price_`)
   - ✅ `STRIPE_PRICE_ID_PREMIUM_30` (should start with `price_`)
   - ✅ `STRIPE_WEBHOOK_SECRET` (should start with `whsec_`)

3. **Check secret values:**
   - Click on each secret to verify the digest matches
   - If any are missing, add them

---

### Solution 4: Check Function Logs

**If function is deployed but still failing:**

1. **Go to Function Logs:**
   ```
   https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions/create-checkout-session/logs
   ```

2. **Look for errors:**
   - Check timestamps matching your request time
   - Look for error messages
   - Common errors:
     - "STRIPE_SECRET_KEY is not set"
     - "Missing price ID for tier"
     - Stripe API errors

---

## 🔧 Diagnostic Tools

### Run Diagnostic Script:

```powershell
.\test-edge-function.ps1
```

This will:
- ✅ Check if function endpoint exists
- ✅ Verify Supabase configuration
- ✅ Provide direct links to fix issues

### Check Browser Console:

1. Open your app in browser
2. Press **F12** to open Developer Tools
3. Go to **Console** tab
4. Look for error messages when clicking "Continue to Secure Checkout"
5. Go to **Network** tab to see the failed request

**What to look for:**
- Status code: 404 = Function not deployed
- Status code: 401 = Function exists but auth issue
- Status code: 500 = Function error (check logs)
- "Failed to fetch" = Network/CORS issue

---

## 📋 Verification Checklist

Before testing, verify:

- [ ] Function `create-checkout-session` exists in Supabase Dashboard
- [ ] Function shows "Active" or "Deployed" status  
- [ ] All required secrets are set (check Secrets page)
- [ ] `.env` file has correct `VITE_SUPABASE_URL` (no quotes)
- [ ] `.env` file has correct `VITE_SUPABASE_PUBLISHABLE_KEY` (no quotes)
- [ ] User is authenticated (signed in)
- [ ] Browser console shows no CORS errors
- [ ] Network tab shows request is being made to correct URL

---

## 🚨 Most Common Issue

**90% of the time, the issue is: The Edge Function is not deployed.**

Even though:
- ✅ Secrets are configured
- ✅ Code exists in your repo
- ✅ Frontend code is correct

**The function must be deployed to Supabase for it to work.**

---

## 🔗 Quick Links

- **Functions Dashboard:** https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions
- **Secrets Page:** https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/settings/functions
- **Deployment Guide:** See `DEPLOY_VIA_DASHBOARD.md`
- **Function Code:** `supabase/functions/create-checkout-session/index.ts`
- **Verification Guide:** See `EDGE_FUNCTION_DEPLOYMENT_VERIFICATION.md`

---

## 📞 Next Steps

1. **Run diagnostic:** `.\test-edge-function.ps1`
2. **Check Supabase Dashboard** for function deployment status
3. **Deploy function** if missing (see Solution 1)
4. **Test again** in your app
5. **Check browser console** for detailed error messages

---

## 💡 Improved Error Messages

The code has been updated to provide better error messages:
- ✅ Direct links to Supabase Dashboard
- ✅ Specific project ID in error messages
- ✅ Clear instructions on what to do
- ✅ Better diagnostics in browser console

Check the browser console (F12) for detailed error information!
