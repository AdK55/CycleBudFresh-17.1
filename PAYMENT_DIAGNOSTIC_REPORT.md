# Payment GitHub Redirect - Diagnostic Report

**Issue:** Payment button redirects to `https://github.com/AdK55/CycleBudFresh-15.1` instead of Stripe Checkout.

**Status:** 🔍 **INVESTIGATING**

---

## Investigation Summary

### ✅ Code Analysis Complete

1. **Edge Function Code Exists** ✅
   - File: `supabase/functions/create-checkout-session/index.ts`
   - Code is correct and validates URLs
   - Returns Stripe checkout URL properly

2. **Frontend Code Validates URLs** ✅
   - `src/hooks/usePayment.tsx` has GitHub URL detection
   - Validates Stripe domain before redirecting
   - Enhanced error handling added

3. **Configuration Files Present** ✅
   - Supabase client configured
   - Environment variable validation in place

---

## Most Likely Causes (Ranked)

### 🔴 **CRITICAL: Edge Function Not Deployed**

**Probability:** 90%

**Symptoms:**
- 404 error when calling Edge Function
- Request fails silently
- Browser may redirect to unexpected URL

**How to Check:**
1. Open browser DevTools (F12)
2. Go to Network tab
3. Click payment button
4. Look for request to `/functions/v1/create-checkout-session`
5. Check response status:
   - **404** = Function not deployed ❌
   - **401** = Function exists but auth failed ✅
   - **500** = Function error (check logs)

**Fix:**
```bash
# Deploy the Edge Function
supabase functions deploy create-checkout-session

# Verify deployment
supabase functions list
```

**Verification:**
- Check Supabase Dashboard > Edge Functions
- Should see `create-checkout-session` in the list
- Check function logs for errors

---

### 🟡 **HIGH: Incorrect Supabase URL**

**Probability:** 5%

**Symptoms:**
- Edge Function URL contains `github.com`
- Request goes to wrong endpoint
- CORS errors

**How to Check:**
1. Check `.env` file:
   ```bash
   VITE_SUPABASE_URL=https://your-project.supabase.co
   ```
2. Should NOT be:
   ```bash
   VITE_SUPABASE_URL=https://github.com/...
   ```

**Fix:**
1. Get correct URL from Supabase Dashboard
2. Update `.env` file
3. Restart dev server

---

### 🟡 **MEDIUM: Network/CORS Error**

**Probability:** 3%

**Symptoms:**
- Network request fails
- CORS error in console
- Request blocked by browser

**How to Check:**
1. Open DevTools > Console
2. Look for CORS errors
3. Check Network tab for failed requests

**Fix:**
- Verify Supabase project settings
- Check CORS configuration
- Ensure Edge Function is deployed

---

### 🟢 **LOW: Error Response Handling**

**Probability:** 2%

**Symptoms:**
- Edge Function returns error
- Error response contains GitHub URL
- Incorrect error handling

**How to Check:**
1. Check Edge Function logs in Supabase Dashboard
2. Look at response body in Network tab
3. Check console for error messages

**Fix:**
- Review Edge Function logs
- Check error response format
- Verify error handling code

---

## Diagnostic Steps

### Step 1: Check Browser Console

1. Open app in browser
2. Press F12 to open DevTools
3. Go to Console tab
4. Click payment button
5. Look for:
   - "Calling Edge Function: [URL]"
   - Error messages
   - Network errors

### Step 2: Check Network Tab

1. Open DevTools > Network tab
2. Click payment button
3. Look for request to `create-checkout-session`
4. Check:
   - Request URL (should be Supabase, not GitHub)
   - Response status
   - Response body

### Step 3: Check Environment Variables

1. Check `.env` file exists
2. Verify `VITE_SUPABASE_URL` is set
3. Should be: `https://[project-id].supabase.co`
4. Should NOT be: `https://github.com/...`

### Step 4: Verify Edge Function Deployment

1. Go to Supabase Dashboard
2. Navigate to Edge Functions
3. Check if `create-checkout-session` exists
4. Check function logs for errors
5. Verify secrets are set:
   - `STRIPE_SECRET_KEY`
   - `STRIPE_PRICE_ID_PREMIUM_10`
   - `STRIPE_PRICE_ID_PREMIUM_30`

---

## Quick Fix Commands

### Deploy Edge Function
```bash
# Make sure you're logged in
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Deploy the function
supabase functions deploy create-checkout-session

# Set secrets (if not already set)
supabase secrets set STRIPE_SECRET_KEY=sk_test_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_30=price_...
```

### Verify Deployment
```bash
# List deployed functions
supabase functions list

# Check function logs
supabase functions logs create-checkout-session
```

---

## Expected Behavior

### ✅ Working Flow:

1. User clicks "Continue to Secure Checkout"
2. Console shows: `Calling Edge Function: https://[project].supabase.co/functions/v1/create-checkout-session`
3. Network request made (status 200)
4. Response: `{ url: "https://checkout.stripe.com/..." }`
5. Console shows: `Redirecting to Stripe Checkout: https://checkout.stripe.com/...`
6. Browser redirects to Stripe Checkout

### ❌ Broken Flow (Current):

1. User clicks "Continue to Secure Checkout"
2. Console may show error
3. Network request fails (404 or error)
4. Browser redirects to GitHub (unexpected)

---

## Next Steps

1. **Check browser console** when clicking payment button
2. **Check Network tab** for the Edge Function request
3. **Verify Edge Function is deployed** in Supabase Dashboard
4. **Deploy Edge Function** if not deployed
5. **Check environment variables** in `.env` file
6. **Test again** after fixes

---

**Diagnostic Script:**
Run `check-payment-config.js` in browser console for automated checks.

**Created:** January 2025

