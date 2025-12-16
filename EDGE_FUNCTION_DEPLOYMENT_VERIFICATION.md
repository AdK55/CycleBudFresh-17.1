# Edge Function Deployment Verification Guide

## 🔍 Quick Diagnostic

Run the diagnostic script to check if your Edge Function is deployed:

```powershell
.\test-edge-function.ps1
```

This will:
- ✅ Check if the function endpoint exists
- ✅ Verify your Supabase configuration
- ✅ Provide direct links to fix issues

---

## 📋 Step-by-Step Verification

### Step 1: Check if Function is Deployed

1. **Go to Supabase Dashboard:**
   - https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/functions

2. **Look for `create-checkout-session`:**
   - ✅ If you see it in the list → Function is deployed
   - ❌ If you DON'T see it → Function needs to be deployed

### Step 2: Verify Function Code

If the function exists, click on it and verify:

1. **Check the code matches:**
   - Should match `supabase/functions/create-checkout-session/index.ts`
   - Key parts:
     - Uses Stripe SDK
     - Validates environment variables
     - Creates checkout sessions

2. **Check deployment status:**
   - Should show "Active" or "Deployed"
   - Check "Last deployed" timestamp

### Step 3: Verify Secrets are Set

1. **Go to Secrets page:**
   - https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/settings/functions

2. **Verify these secrets exist:**
   - ✅ `STRIPE_SECRET_KEY` (starts with `sk_test_` or `sk_live_`)
   - ✅ `STRIPE_PRICE_ID_PREMIUM_10` (starts with `price_`)
   - ✅ `STRIPE_PRICE_ID_PREMIUM_30` (starts with `price_`)
   - ✅ `STRIPE_WEBHOOK_SECRET` (starts with `whsec_`)
   - ✅ `SUPABASE_URL` (auto-injected, but should exist)
   - ✅ `SUPABASE_SERVICE_ROLE_KEY` (auto-injected, but should exist)

### Step 4: Test Function Endpoint

**Option A: Using Browser Console**

1. Open your app in browser
2. Press F12 to open Developer Tools
3. Go to Console tab
4. Run this command (replace with your actual session token):

```javascript
fetch('https://tzejojjfpfnarmkfbimt.supabase.co/functions/v1/create-checkout-session', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_SESSION_TOKEN',
    'apikey': 'YOUR_SUPABASE_ANON_KEY'
  },
  body: JSON.stringify({
    tier: 'premium_10',
    userId: 'test-user-id',
    successUrl: 'https://example.com/success',
    cancelUrl: 'https://example.com/cancel'
  })
})
.then(r => r.json())
.then(console.log)
.catch(console.error);
```

**Option B: Using PowerShell Script**

```powershell
.\test-edge-function.ps1
```

---

## 🚨 Common Issues & Solutions

### Issue 1: Function Returns 404

**Symptom:** Error message says "Edge Function not deployed (404)"

**Solution:**
1. Function is not deployed
2. Follow deployment instructions in `DEPLOY_VIA_DASHBOARD.md`
3. Or use Supabase CLI: `supabase functions deploy create-checkout-session`

### Issue 2: Function Returns 401

**Symptom:** Error message says "Unauthorized" or "Authentication failed"

**Solution:**
1. This is actually GOOD - it means the function exists!
2. The issue is with authentication
3. Check:
   - User is signed in
   - Session token is valid
   - Try signing out and back in

### Issue 3: Function Returns 500

**Symptom:** Error message says "Payment service error (500)"

**Solution:**
1. Function is deployed but has an error
2. Check function logs in Supabase Dashboard:
   - Go to Edge Functions > create-checkout-session > Logs
3. Common causes:
   - Missing secrets (STRIPE_SECRET_KEY, etc.)
   - Invalid Stripe configuration
   - Database connection issues

### Issue 4: "Failed to fetch" Error

**Symptom:** Network error, CORS error, or connection refused

**Solution:**
1. Check internet connection
2. Check if Supabase URL is correct in `.env` file
3. Verify no firewall/proxy blocking requests
4. Check browser console for CORS errors

### Issue 5: Secrets Not Found

**Symptom:** Function logs show "STRIPE_SECRET_KEY is not set"

**Solution:**
1. Go to Supabase Dashboard > Settings > Edge Functions > Secrets
2. Add missing secrets
3. Redeploy function (secrets are injected at deployment time)

---

## ✅ Verification Checklist

Before reporting issues, verify:

- [ ] Function `create-checkout-session` exists in Supabase Dashboard
- [ ] Function shows "Active" or "Deployed" status
- [ ] All required secrets are set (check Secrets page)
- [ ] `.env` file has `VITE_SUPABASE_URL` set correctly
- [ ] `.env` file has `VITE_SUPABASE_PUBLISHABLE_KEY` set correctly
- [ ] User is authenticated (signed in)
- [ ] Browser console shows no CORS errors
- [ ] Network tab shows the request is being made

---

## 🔗 Quick Links

- **Functions Dashboard:** https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/functions
- **Secrets Page:** https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/settings/functions
- **Deployment Guide:** See `DEPLOY_VIA_DASHBOARD.md`
- **Function Code:** `supabase/functions/create-checkout-session/index.ts`

---

## 📞 Getting Help

If you've verified all the above and still have issues:

1. **Check browser console (F12):**
   - Look for error messages
   - Check Network tab for failed requests
   - Note the exact error message and status code

2. **Check Supabase Function Logs:**
   - Go to Edge Functions > create-checkout-session > Logs
   - Look for error messages
   - Check timestamps to match with your request

3. **Run diagnostic script:**
   ```powershell
   .\test-edge-function.ps1
   ```

4. **Collect information:**
   - Error message from app
   - Browser console errors
   - Function logs from Supabase
   - Status code from Network tab
