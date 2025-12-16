# Payment Button Redirecting to GitHub - Fix

**Issue:** When clicking the payment button, users are redirected to `https://github.com/AdK55/CycleBudFresh-15.1` instead of Stripe Checkout.

**Status:** 🔧 **FIXING**

---

## Root Cause Analysis

The most likely causes are:

1. **Edge Function Not Deployed**
   - The `create-checkout-session` Edge Function may not be deployed to Supabase
   - The request fails and somehow redirects to GitHub

2. **Incorrect Supabase URL**
   - `VITE_SUPABASE_URL` might be misconfigured
   - Could be pointing to GitHub instead of Supabase

3. **Network/CORS Error**
   - Request is blocked
   - Browser or extension redirecting

4. **Error Response Handling**
   - Edge Function returns an error
   - Error handling incorrectly redirects

---

## Fixes Applied

### 1. Enhanced URL Validation in `usePayment.tsx`

**Added:**
- ✅ Validation that Supabase URL is not a GitHub URL
- ✅ Better error messages
- ✅ Detailed logging of function URL
- ✅ Response validation before redirecting

**Code:**
```typescript
// Validate Supabase URL is not a GitHub URL (safety check)
if (supabaseUrl.includes('github.com')) {
  console.error('ERROR: Supabase URL appears to be a GitHub URL:', supabaseUrl);
  throw new Error('Invalid Supabase URL configuration. Please check your environment variables.');
}
```

### 2. Enhanced Response Validation

**Added:**
- ✅ Type checking for response
- ✅ URL format validation
- ✅ Stripe domain validation
- ✅ Better error messages

### 3. Edge Function Validation

**Added:**
- ✅ Session URL validation before returning
- ✅ Stripe domain check
- ✅ Better error responses

---

## Debugging Steps

### Check Environment Variables

1. **Verify `.env` file:**
   ```bash
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGc...
   ```

2. **Check browser console:**
   - Look for error messages
   - Check what URL is being called
   - Check what response is received

3. **Check Network tab:**
   - See if the Edge Function request is being made
   - Check the response status and body
   - Verify the URL being called

### Common Issues

1. **Edge Function Not Deployed:**
   ```bash
   # Deploy the function
   supabase functions deploy create-checkout-session
   ```

2. **Wrong Supabase URL:**
   - Check `.env` file
   - Should be: `https://[project-ref].supabase.co`
   - NOT: `https://github.com/...`

3. **Missing Environment Variables:**
   - Check Supabase dashboard for Edge Function secrets
   - Verify `STRIPE_SECRET_KEY` is set
   - Verify `STRIPE_PRICE_ID_PREMIUM_10` and `STRIPE_PRICE_ID_PREMIUM_30` are set

---

## Testing

1. **Check Console Logs:**
   - Open browser DevTools
   - Click payment button
   - Check console for:
     - "Calling Edge Function: [URL]"
     - "Checkout session response: [response]"
     - Any error messages

2. **Check Network Requests:**
   - Open Network tab
   - Click payment button
   - Look for request to `/functions/v1/create-checkout-session`
   - Check response status and body

3. **Verify Edge Function:**
   - Check Supabase dashboard
   - Go to Edge Functions
   - Verify `create-checkout-session` is deployed
   - Check function logs for errors

---

## Expected Behavior

1. User clicks "Continue to Secure Checkout"
2. Console shows: "Calling Edge Function: https://[project].supabase.co/functions/v1/create-checkout-session"
3. Network request is made to Edge Function
4. Response contains: `{ url: "https://checkout.stripe.com/..." }`
5. Console shows: "Redirecting to Stripe Checkout: https://checkout.stripe.com/..."
6. Browser redirects to Stripe Checkout page

---

## If Still Redirecting to GitHub

1. **Check `.env` file** - Make sure `VITE_SUPABASE_URL` is correct
2. **Check browser console** - Look for error messages
3. **Check Network tab** - See what request is being made
4. **Deploy Edge Function** - Make sure it's deployed to Supabase
5. **Check Supabase Dashboard** - Verify function exists and has correct secrets

---

**Next Steps:**
1. Check environment variables
2. Deploy Edge Function if not deployed
3. Test payment flow
4. Check console and network logs

