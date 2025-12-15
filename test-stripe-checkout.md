# Test Stripe Checkout - Step by Step

## Quick Test Guide

### Prerequisites
1. ✅ Stripe account created
2. ✅ Test API keys obtained
3. ✅ Products and Prices created in Stripe Dashboard
4. ✅ Environment variables set
5. ✅ Edge Functions deployed

---

## Test Flow

### 1. Start the App
```bash
npm run dev
```

### 2. Navigate to Dashboard
- Sign in to the app
- Go to Dashboard

### 3. Trigger Upgrade Dialog
**Option A:** Click "Upgrade" button (if at limit)  
**Option B:** Try to add a person when at limit

### 4. Select Plan
- Click **"Yeah, upgrade to Standard!"** for $1/month
- OR Click **"Yeah, upgrade to Plus!"** for $5/month

### 5. Review Payment Page
**Expected:**
- ✅ Order Summary shows correct plan and price
- ✅ Payment methods listed: Google Pay, Apple Pay, Credit Cards, Stripe Link
- ✅ "Continue to Secure Checkout" button visible

### 6. Click Checkout
- Click **"Continue to Secure Checkout"**
- Should redirect to Stripe Checkout

### 7. On Stripe Checkout Page
**What to look for:**
- ✅ **Google Pay button** (top of form, if available)
- ✅ **Apple Pay button** (top of form, if on iOS/Safari)
- ✅ **Credit card form** (always visible)
- ✅ **Stripe Link** (if you've used Stripe before)

### 8. Test Payment Methods

#### Test with Credit Card:
1. Enter test card: `4242 4242 4242 4242`
2. Expiry: `12/34`
3. CVC: `123`
4. ZIP: `12345`
5. Click "Subscribe"
6. ✅ Should redirect back to app
7. ✅ Should show success message

#### Test with Google Pay (if available):
1. Click "Google Pay" button
2. Select payment method
3. Complete payment
4. ✅ Should redirect back to app
5. ✅ Should show success message

#### Test with Apple Pay (if on iOS):
1. Click "Apple Pay" button
2. Authenticate (Face ID/Touch ID)
3. Complete payment
4. ✅ Should redirect back to app
5. ✅ Should show success message

### 9. Verify Success
- ✅ Success message appears
- ✅ Redirects to Dashboard
- ✅ Subscription tier updated
- ✅ Can add more people (based on new tier limit)

---

## Expected Console Output

**Browser Console:**
```
Creating checkout session for tier: premium_10
Checkout session created, redirecting...
```

**After Payment:**
```
Verifying checkout session: cs_test_...
Payment verified successfully
Subscription activated: premium_10
```

---

## Troubleshooting

### Google Pay/Apple Pay Not Showing?
- **Check browser:** Must be Chrome/Edge/Safari (desktop) or Chrome (Android) or Safari (iOS)
- **Check device:** Apple Pay requires Apple device
- **Check HTTPS:** Must be on HTTPS (localhost is OK for testing)
- **Check Stripe account:** Must be in test mode with test keys

### Checkout Session Creation Fails?
- Check Supabase Edge Function logs
- Verify `STRIPE_SECRET_KEY` is set
- Verify `STRIPE_PRICE_ID_PREMIUM_10` and `STRIPE_PRICE_ID_PREMIUM_100` are set
- Verify Price IDs exist in Stripe Dashboard

### Payment Completes But No Update?
- Check webhook configuration
- Check webhook events in Stripe Dashboard
- Check Edge Function logs for webhook processing
- Try manual refresh of profile

---

## Test Checklist

- [ ] Upgrade dialog opens
- [ ] "Yeah, upgrade to..." button works
- [ ] Payment page loads
- [ ] Payment methods listed correctly
- [ ] Checkout button redirects to Stripe
- [ ] Stripe Checkout shows Google Pay (if available)
- [ ] Stripe Checkout shows Apple Pay (if available)
- [ ] Credit card payment works
- [ ] Payment verification succeeds
- [ ] Subscription updates correctly
- [ ] Success message shows
- [ ] Redirects to Dashboard
- [ ] User can access premium features

---

**Ready to test!** Follow the steps above to verify the complete checkout flow.

