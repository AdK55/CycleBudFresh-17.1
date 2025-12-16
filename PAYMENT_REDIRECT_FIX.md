# Payment Redirect Issue Fix
**Issue:** Payment button redirects to GitHub URL instead of Stripe Checkout  
**Status:** 🔧 **FIXING**

---

## Problem

When clicking the payment button, users are redirected to:
`https://github.com/AdK55/CycleBudFresh-15.1`

Instead of the expected Stripe Checkout URL:
`https://checkout.stripe.com/pay/...`

---

## Root Cause Analysis

### Possible Causes:

1. **Edge Function Not Deployed**
   - The `create-checkout-session` Edge Function may not be deployed
   - Request fails and browser redirects to a fallback URL

2. **Edge Function Error**
   - Function returns an error response
   - Error handling might be redirecting incorrectly

3. **Environment Variable Issue**
   - `VITE_SUPABASE_URL` might be incorrectly configured
   - Function URL construction might be wrong

4. **Network/CORS Issue**
   - Request blocked by CORS
   - Browser redirects as fallback

5. **Response Parsing Error**
   - Response format is unexpected
   - URL extraction fails

---

## Fixes Applied

### 1. Enhanced Error Handling in `usePayment.tsx`

**Added:**
- ✅ Detailed error logging
- ✅ Response validation
- ✅ URL validation (checks for Stripe domain)
- ✅ Better error messages for users

**Code Changes:**
```typescript
// Validate URL is a Stripe checkout URL
if (!url.includes('checkout.stripe.com') && !url.includes('stripe.com')) {
  console.error('Invalid checkout URL returned:', url);
  throw new Error(`Invalid checkout URL returned: ${url}`);
}
```

### 2. Enhanced Edge Function Validation

**Added:**
- ✅ Session URL validation
- ✅ Stripe domain check
- ✅ Better error responses
- ✅ Detailed logging

**Code Changes:**
```typescript
// Validate session URL
if (!session.url) {
  return new Response(
    JSON.stringify({ error: "Stripe session created but no checkout URL returned" }),
    { status: 500 }
  );
}

// Validate URL is from Stripe
if (!session.url.includes('checkout.stripe.com')) {
  return new Response(
    JSON.stringify({ error: `Invalid checkout URL: ${session.url}` }),
    { status: 500 }
  );
}
```

---

## Debugging Steps

### Step 1: Check Browser Console

Open browser DevTools (F12) and check:
1. **Console Tab** - Look for error messages
2. **Network Tab** - Check the request to `create-checkout-session`
   - Status code
   - Response body
   - Request URL

### Step 2: Verify Edge Function Deployment

```bash
# Check if function is deployed
supabase functions list

# Check function logs
supabase functions logs create-checkout-session
```

### Step 3: Verify Environment Variables

Check `.env` file:
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGc...
```

### Step 4: Test Edge Function Directly

```bash
# Test the function
curl -X POST https://your-project.supabase.co/functions/v1/create-checkout-session \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "apikey: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "tier": "premium_10",
    "userId": "user-id",
    "successUrl": "http://localhost:5173/payment?session_id={CHECKOUT_SESSION_ID}&tier=premium_10",
    "cancelUrl": "http://localhost:5173/payment?canceled=true&tier=premium_10"
  }'
```

---

## Expected Behavior

### When Payment Button is Clicked:

1. **Loading State**
   - Button shows "Processing..."
   - Loading spinner visible

2. **API Call**
   - POST request to `/functions/v1/create-checkout-session`
   - Request includes tier, userId, successUrl, cancelUrl

3. **Response**
   - Status: 200 OK
   - Body: `{ "url": "https://checkout.stripe.com/pay/...", "sessionId": "cs_..." }`

4. **Redirect**
   - `window.location.href = url`
   - Browser navigates to Stripe Checkout

### If Error Occurs:

1. **Error Toast**
   - Shows error message
   - User stays on payment page
   - Can retry

2. **Console Logs**
   - Detailed error information
   - Request/response details

---

## Common Issues & Solutions

### Issue 1: Edge Function Not Deployed

**Symptoms:**
- 404 error in network tab
- "Function not found" error

**Solution:**
```bash
supabase functions deploy create-checkout-session
```

### Issue 2: Missing Environment Variables

**Symptoms:**
- 500 error from Edge Function
- "STRIPE_SECRET_KEY is not set" in logs

**Solution:**
Set environment variables in Supabase Dashboard:
- `STRIPE_SECRET_KEY`
- `STRIPE_PRICE_ID_PREMIUM_10`
- `STRIPE_PRICE_ID_PREMIUM_30`
- `SUPABASE_SERVICE_ROLE_KEY`

### Issue 3: Invalid Stripe Configuration

**Symptoms:**
- Stripe API errors
- "Invalid price ID" errors

**Solution:**
1. Create products in Stripe Dashboard
2. Copy Price IDs
3. Set as environment variables

### Issue 4: CORS Issues

**Symptoms:**
- Network request blocked
- CORS error in console

**Solution:**
- Edge Functions should handle CORS automatically
- Check Supabase project settings

---

## Testing Checklist

- [ ] Open browser DevTools (F12)
- [ ] Navigate to payment page
- [ ] Click "Continue to Secure Checkout"
- [ ] Check Console tab for errors
- [ ] Check Network tab for request to `create-checkout-session`
- [ ] Verify request status (should be 200)
- [ ] Verify response body contains Stripe URL
- [ ] Verify redirect happens to Stripe (not GitHub)

---

## Next Steps

1. **Check Browser Console**
   - Look for the detailed error logs we added
   - Check what URL is being returned

2. **Check Network Tab**
   - See the actual request/response
   - Verify the Edge Function is being called

3. **Verify Edge Function Deployment**
   - Ensure function is deployed
   - Check function logs in Supabase Dashboard

4. **Test Edge Function Directly**
   - Use curl or Postman to test
   - Verify it returns correct Stripe URL

---

**Status:** 🔧 **FIXING** - Enhanced error handling and validation added  
**Next:** Need to check browser console/network tab to identify exact issue

