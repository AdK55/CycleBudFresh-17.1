# Stripe Checkout Testing Guide

## ✅ Enhanced Checkout Features

The checkout system has been enhanced to support:
- ✅ Google Pay
- ✅ Apple Pay
- ✅ Stripe Link (one-click payments)
- ✅ Credit & Debit Cards
- ✅ Automatic payment method detection

---

## 🧪 Testing the Checkout Flow

### Step 1: Navigate to Upgrade

1. Sign in to the app
2. Go to Dashboard
3. Click "Upgrade" button (when at limit) OR
4. Click "Upgrade" in the UpgradeDialog

### Step 2: Select Plan

1. **Standard Plan ($1/month)**
   - Click "Upgrade to Standard" or "Yeah, upgrade to Standard!"
   - Should redirect to `/payment?tier=premium_10`

2. **Plus Plan ($5/month)**
   - Click "Upgrade to Plus" or "Yeah, upgrade to Plus!"
   - Should redirect to `/payment?tier=premium_100`

### Step 3: Review Payment Page

**What you should see:**
- ✅ Order Summary with correct plan and price
- ✅ Payment Method section showing:
  - Credit & Debit Cards
  - Apple Pay
  - Google Pay
  - Stripe Link
- ✅ "Continue to Secure Checkout" button

### Step 4: Click Checkout Button

1. Click "Continue to Secure Checkout"
2. Should see loading state briefly
3. Should redirect to Stripe Checkout page

### Step 5: Stripe Checkout Page

**What you should see on Stripe Checkout:**
- ✅ Subscription details (plan name, price, billing cycle)
- ✅ **Google Pay button** (if available on your device/browser)
- ✅ **Apple Pay button** (if on iOS/Safari)
- ✅ **Credit card form** (always available)
- ✅ **Stripe Link option** (if you've used Stripe before)
- ✅ Billing address collection
- ✅ Secure payment form

### Step 6: Complete Payment

**Test Card (Stripe Test Mode):**
- Card: `4242 4242 4242 4242`
- Expiry: Any future date (e.g., `12/34`)
- CVC: Any 3 digits (e.g., `123`)
- ZIP: Any 5 digits (e.g., `12345`)

**Payment Methods to Test:**
1. **Credit Card**: Enter test card details
2. **Google Pay**: Click Google Pay button (if available)
3. **Apple Pay**: Click Apple Pay button (if on iOS)
4. **Stripe Link**: Use saved payment method (if available)

### Step 7: Verify Success

**After payment:**
1. Should redirect back to `/payment?session_id={SESSION_ID}&tier={TIER}`
2. Should show "Payment Successful!" message
3. Should redirect to Dashboard after 2 seconds
4. Should see success toast: "Subscription Activated!"
5. Subscription tier should be updated in database
6. User should be able to add more people (based on new tier)

---

## 🔍 Testing Checklist

### Payment Page
- [ ] Page loads correctly
- [ ] Correct plan and price displayed
- [ ] Payment methods listed (Google Pay, Apple Pay, Cards, Link)
- [ ] "Continue to Secure Checkout" button works
- [ ] Loading state shows when processing

### Stripe Checkout
- [ ] Redirects to Stripe Checkout
- [ ] Google Pay button appears (if available)
- [ ] Apple Pay button appears (if on iOS)
- [ ] Credit card form works
- [ ] Can complete payment with test card
- [ ] Can use Google Pay (if available)
- [ ] Can use Apple Pay (if on iOS)

### Payment Verification
- [ ] Redirects back after payment
- [ ] Success message displays
- [ ] Subscription tier updates correctly
- [ ] User can access premium features
- [ ] Receipt/transaction created in database

### Error Handling
- [ ] Cancel button works
- [ ] Error messages display correctly
- [ ] Can retry after error

---

## 🛠️ Stripe Configuration

### Required Environment Variables

**Client-Side (.env):**
```bash
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

**Server-Side (Supabase Secrets):**
```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID_PREMIUM_10=price_...
STRIPE_PRICE_ID_PREMIUM_100=price_...
```

### Stripe Dashboard Setup

1. **Create Products:**
   - Standard Plan: $1/month recurring
   - Plus Plan: $5/month recurring

2. **Get Price IDs:**
   - Copy Price IDs from Products page
   - Add to Supabase Secrets

3. **Configure Webhook:**
   - URL: `https://your-project.supabase.co/functions/v1/stripe-webhook`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`

---

## 🧪 Test Scenarios

### Scenario 1: Standard Plan Upgrade
1. User on Free tier
2. Clicks "Upgrade" → Selects Standard
3. Clicks "Yeah, upgrade to Standard!"
4. Redirects to payment page
5. Clicks "Continue to Secure Checkout"
6. Uses Google Pay (or test card)
7. Completes payment
8. ✅ Subscription updated to `premium_10`
9. ✅ Can track up to 10 people

### Scenario 2: Plus Plan Upgrade
1. User on Free or Standard tier
2. Clicks "Upgrade" → Selects Plus
3. Clicks "Yeah, upgrade to Plus!"
4. Redirects to payment page
5. Clicks "Continue to Secure Checkout"
6. Uses Apple Pay (or test card)
7. Completes payment
8. ✅ Subscription updated to `premium_100`
9. ✅ Can track up to 100 people

### Scenario 3: Payment Cancellation
1. User clicks checkout
2. Redirects to Stripe Checkout
3. Clicks "Cancel" or closes window
4. ✅ Redirects back to payment page
5. ✅ Shows "Payment was canceled" message
6. ✅ Can try again

---

## 🔒 Security Features

- ✅ Server-side payment verification
- ✅ Webhook signature verification
- ✅ 3D Secure enabled (automatic)
- ✅ Billing address collection
- ✅ PCI DSS compliant (Stripe handles)
- ✅ No sensitive data stored client-side

---

## 📱 Payment Method Availability

### Google Pay
- **Available on:** Chrome, Edge, Safari (desktop), Android Chrome
- **Requirements:** Google account, saved payment method
- **Auto-detected:** Yes, Stripe automatically shows if available

### Apple Pay
- **Available on:** Safari (iOS, macOS), iOS apps
- **Requirements:** Apple device, Apple Pay set up
- **Auto-detected:** Yes, Stripe automatically shows if available

### Stripe Link
- **Available on:** All browsers
- **Requirements:** Previous Stripe payment
- **Auto-detected:** Yes, Stripe automatically shows if available

### Credit Cards
- **Available on:** All browsers/devices
- **Always shown:** Yes

---

## 🐛 Troubleshooting

### Issue: Google Pay/Apple Pay not showing
**Solution:**
- Check you're using a supported browser/device
- Verify Stripe account is in test mode (for testing)
- Check browser console for errors
- Ensure HTTPS is enabled (required for payment methods)

### Issue: Checkout session creation fails
**Solution:**
- Check `STRIPE_SECRET_KEY` is set in Supabase Secrets
- Verify `STRIPE_PRICE_ID_PREMIUM_10` and `STRIPE_PRICE_ID_PREMIUM_100` are set
- Check Edge Function logs in Supabase Dashboard
- Verify Price IDs exist in Stripe Dashboard

### Issue: Payment completes but subscription not updated
**Solution:**
- Check webhook is configured correctly
- Verify `STRIPE_WEBHOOK_SECRET` is set
- Check webhook events in Stripe Dashboard
- Check Edge Function logs for webhook processing
- Try manual verification via `verify-checkout-session`

---

## ✅ Success Criteria

- [x] Checkout page loads correctly
- [x] All payment methods listed
- [x] Stripe Checkout redirects work
- [x] Google Pay available (when supported)
- [x] Apple Pay available (when supported)
- [x] Credit card payment works
- [x] Payment verification succeeds
- [x] Subscription updates correctly
- [x] Error handling works

---

**Last Updated:** January 2025  
**Status:** ✅ Ready for testing

