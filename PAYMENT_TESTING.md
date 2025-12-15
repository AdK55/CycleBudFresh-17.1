# Payment Functions Testing Guide

## Overview

This document outlines how to test all payment functions, with special focus on Plus tier (premium_100) subscriptions.

## Test Scenarios

### 1. Standard Tier (premium_10) - $1/month

**Test Flow:**
1. User clicks "Upgrade" on dashboard
2. Selects "Standard" plan
3. Redirected to `/payment?tier=premium_10`
4. Clicks "Continue to PayPal Checkout"
5. Redirected to PayPal.me link
6. Completes payment
7. Returns to app (or manually verifies)
8. Subscription updated to `premium_10`
9. User can now track up to 10 people

**Expected Results:**
- ✅ Tier correctly set to `premium_10`
- ✅ Limit increased to 10 people
- ✅ PayPal transaction ID stored (if available)
- ✅ Success toast shown
- ✅ Profile refreshed

### 2. Plus Tier (premium_100) - $5/month

**Test Flow:**
1. User clicks "Upgrade" on dashboard
2. Selects "Plus" plan (or only option if on Standard)
3. Redirected to `/payment?tier=premium_100`
4. Clicks "Continue to PayPal Checkout"
5. Redirected to PayPal.me link with $5 amount
6. Completes payment
7. Returns to app (or manually verifies)
8. Subscription updated to `premium_100`
9. User can now track up to 100 people

**Expected Results:**
- ✅ Tier correctly set to `premium_100`
- ✅ Limit increased to 100 people
- ✅ PayPal transaction ID stored (if available)
- ✅ Success toast shows "Plus plan activated"
- ✅ Profile refreshed
- ✅ All charts and features work with new limit

### 3. Manual Verification (PayPal.me Links)

**Test Flow:**
1. User initiates payment
2. Redirected to PayPal.me
3. Completes payment on PayPal
4. Returns to app (may not auto-redirect)
5. Sees "Payment Completed?" section
6. Clicks "Verify Payment"
7. Subscription activated

**Expected Results:**
- ✅ Manual verify button appears
- ✅ Verification succeeds if payment was recent (< 1 hour)
- ✅ Error shown if verification expired
- ✅ Subscription updated correctly

### 4. Error Handling

**Test Cases:**
- ❌ User not authenticated → Error toast
- ❌ Invalid tier → Error toast
- ❌ Payment session expired → Error toast
- ❌ Database update fails → Error toast with retry option
- ❌ User ID mismatch → Error toast

## Functions to Test

### `createPayPalCheckout(tier: SubscriptionTier)`

**Inputs:**
- `tier`: 'premium_10' or 'premium_100'

**Expected Behavior:**
- Validates user is authenticated
- Validates tier is valid
- Validates PayPal email is configured
- Stores pending payment info in sessionStorage
- Redirects to PayPal.me link

**Test Cases:**
1. ✅ Valid tier (premium_10) → Redirects to PayPal
2. ✅ Valid tier (premium_100) → Redirects to PayPal with $5
3. ❌ Invalid tier → Error toast
4. ❌ Not authenticated → Error toast
5. ❌ PayPal email not configured → Error toast

### `verifyPayPalPayment(paymentId: string, payerId: string)`

**Inputs:**
- `paymentId`: PayPal transaction ID (or 'manual' for PayPal.me)
- `payerId`: PayPal payer ID (optional)

**Expected Behavior:**
- Validates user is authenticated
- Retrieves pending tier from sessionStorage
- Validates tier is valid (premium_10 or premium_100)
- Updates database with new subscription tier
- Stores PayPal transaction ID
- Refreshes user profile
- Shows success toast

**Test Cases:**
1. ✅ Valid payment with paymentId → Subscription updated
2. ✅ Manual verification (PayPal.me) → Subscription updated
3. ✅ Plus tier (premium_100) → Correctly set to premium_100
4. ❌ No pending payment → Error
5. ❌ User ID mismatch → Error
6. ❌ Database update fails → Error

### `manualVerifyPayment()`

**Inputs:** None (uses sessionStorage)

**Expected Behavior:**
- Checks for pending payment in sessionStorage
- Validates payment is recent (< 1 hour)
- Updates subscription tier
- Clears sessionStorage
- Shows success toast

**Test Cases:**
1. ✅ Recent payment (< 1 hour) → Verification succeeds
2. ✅ Plus tier payment → Correctly activated
3. ❌ No pending payment → Error
4. ❌ Payment expired (> 1 hour) → Error
5. ❌ Invalid tier → Error

### `cancelSubscription()`

**Inputs:** None

**Expected Behavior:**
- Updates user tier to 'free'
- Refreshes profile
- Shows success toast

**Test Cases:**
1. ✅ Cancel Standard tier → Back to free
2. ✅ Cancel Plus tier → Back to free
3. ❌ Not authenticated → Error

## Database Updates

### Profile Table Updates

When subscription is activated:
```sql
UPDATE profiles
SET 
  subscription_tier = 'premium_100',  -- or 'premium_10'
  stripe_customer_id = 'paypal_{transaction_id}',  -- Repurposed field
  updated_at = NOW()
WHERE user_id = '{user_id}'
```

### Validation

- ✅ Tier is valid: 'premium_10' or 'premium_100'
- ✅ User ID matches authenticated user
- ✅ Update succeeds
- ✅ Profile refresh works

## Plus Tier Specific Tests

### Test Plus Tier Subscription

1. **Start with Free Tier**
   - Current limit: 1 person
   - Current tier: 'free'

2. **Upgrade to Plus**
   - Click upgrade → Select Plus
   - Complete PayPal payment ($5)
   - Verify subscription

3. **Verify Plus Tier Features**
   - ✅ Limit increased to 100 people
   - ✅ Can add more than 10 people
   - ✅ All charts work correctly
   - ✅ No upgrade prompts shown
   - ✅ Settings shows "Plus - $5/mo"

4. **Test Adding People**
   - Add person 1-10 → ✅ Success
   - Add person 11-100 → ✅ Success
   - Try to add person 101 → ❌ Upgrade prompt (shouldn't happen, but test edge case)

## Environment Variables Required

```bash
VITE_PAYPAL_EMAIL=your-paypal-username-or-email
```

## Known Limitations

1. **PayPal.me Links**
   - Don't support return URLs
   - Require manual verification
   - No automatic payment verification

2. **Production Recommendations**
   - Use PayPal REST API for proper integration
   - Implement PayPal webhooks for payment verification
   - Add PayPal transaction ID field to database
   - Implement proper payment verification with PayPal API

## Testing Checklist

- [ ] Standard tier subscription works
- [ ] Plus tier subscription works
- [ ] Manual verification works
- [ ] Error handling works
- [ ] Database updates correctly
- [ ] Profile refresh works
- [ ] Toast notifications show
- [ ] Limits update correctly
- [ ] Cancel subscription works
- [ ] Plus tier allows 100 people

