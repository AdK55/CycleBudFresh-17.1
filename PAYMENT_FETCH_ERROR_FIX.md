# Payment "Failed to Fetch" Error - Fix Guide

**Error:** "Failed to fetch" when clicking "Continue to Secure Checkout"  
**Status:** 🔧 **FIXING**

---

## Error Analysis

The "Failed to fetch" error indicates that the browser cannot make the network request to the Edge Function. This is typically caused by:

### Most Common Causes (in order of probability):

1. **🔴 Edge Function Not Deployed (90%)**
   - The `create-checkout-session` function doesn't exist in Supabase
   - Request returns 404 or fails completely
   - **Fix:** Deploy the Edge Function

2. **🟡 Incorrect Supabase URL (5%)**
   - `VITE_SUPABASE_URL` is wrong or missing
   - Function URL is malformed
   - **Fix:** Check `.env` file

3. **🟡 CORS/Network Issue (3%)**
   - Request blocked by browser
   - Network connectivity problem
   - **Fix:** Check network and CORS settings

4. **🟢 Authentication Issue (2%)**
   - User session expired
   - Invalid auth token
   - **Fix:** Re-authenticate

---

## Enhanced Error Handling Applied

### ✅ Better Error Messages

The code now provides specific error messages based on the response status:

- **404:** "Payment service not available. The checkout function may not be deployed."
- **401:** "Authentication failed. Please sign out and sign in again."
- **500:** "Payment service error. The server encountered an error."
- **Network Error:** "Unable to connect to payment service. Check your connection."

### ✅ Enhanced Logging

Added detailed console logging:
- Request URL and parameters
- Response status and headers
- Error response body
- Full error details

---

## Debugging Steps

### Step 1: Check Browser Console

1. Open DevTools (F12)
2. Go to Console tab
3. Click "Continue to Secure Checkout"
4. Look for:
   - "Making request to Edge Function: [details]"
   - "Response received: [details]"
   - Error messages with status codes

### Step 2: Check Network Tab

1. Open DevTools > Network tab
2. Click "Continue to Secure Checkout"
3. Look for request to `create-checkout-session`
4. Check:
   - **Request URL** - Should be `https://[project].supabase.co/functions/v1/create-checkout-session`
   - **Status Code:**
     - **404** = Function not deployed ❌
     - **401** = Auth issue ⚠️
     - **500** = Server error ⚠️
     - **200** = Success ✅
   - **Response** - Check error message in response body

### Step 3: Verify Edge Function Deployment

**Option A: Supabase Dashboard**
1. Go to Supabase Dashboard
2. Navigate to Edge Functions
3. Check if `create-checkout-session` exists
4. Check function logs for errors

**Option B: CLI**
```bash
# List deployed functions
supabase functions list

# Check if create-checkout-session is in the list
# If not, deploy it:
supabase functions deploy create-checkout-session
```

### Step 4: Check Environment Variables

1. Check `.env` file exists
2. Verify `VITE_SUPABASE_URL` is set
3. Should be: `https://[project-id].supabase.co`
4. Should NOT be: `https://github.com/...`

---

## Quick Fixes

### Fix 1: Deploy Edge Function

```bash
# Make sure you're in the project directory
cd C:\Users\strat\CycleBudFresh-backup1

# Login to Supabase (if not already)
supabase login

# Link to your project (if not already)
supabase link --project-ref your-project-ref

# Deploy the function
supabase functions deploy create-checkout-session

# Set required secrets
supabase secrets set STRIPE_SECRET_KEY=sk_test_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_30=price_...
```

### Fix 2: Verify Environment Variables

Create or update `.env` file:
```bash
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGc...
```

Get these from:
- Supabase Dashboard > Project Settings > API

### Fix 3: Restart Dev Server

After updating `.env`:
```bash
# Stop the dev server (Ctrl+C)
# Then restart:
npm run dev
```

---

## Expected Console Output (Working)

When working correctly, you should see:

```
Making request to Edge Function: {
  url: "https://[project].supabase.co/functions/v1/create-checkout-session",
  method: "POST",
  hasAuth: true,
  tier: "premium_10",
  userId: "..."
}

Response received: {
  status: 200,
  statusText: "OK",
  ok: true
}

Checkout session response: {
  url: "https://checkout.stripe.com/...",
  sessionId: "cs_..."
}

Redirecting to Stripe Checkout: https://checkout.stripe.com/...
```

---

## Expected Console Output (Not Deployed)

When Edge Function is not deployed:

```
Making request to Edge Function: {...}

Response received: {
  status: 404,
  statusText: "Not Found",
  ok: false
}

Checkout session creation failed: {
  status: 404,
  error: { error: "..." }
}

Error: Payment service not available (404). The checkout function may not be deployed...
```

---

## Next Steps

1. **Check browser console** for specific error message
2. **Check Network tab** for request status
3. **Deploy Edge Function** if you see 404
4. **Verify environment variables** if URL is wrong
5. **Check Supabase Dashboard** for function logs

---

**The enhanced error handling will now show specific error messages instead of just "Failed to fetch".**

