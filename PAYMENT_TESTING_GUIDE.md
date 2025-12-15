# Payment System Testing Guide

## ✅ Complete Payment Flow Review & Fixes

### Issues Fixed

1. **PayPal SDK Loading**
   - Added proper error handling and logging
   - Added delay to ensure DOM is ready
   - Better error messages for configuration issues

2. **Payment Verification**
   - Fixed payment ID extraction from PayPal order
   - Improved error handling
   - Added console logging for debugging

3. **Plus Plan Upgrade Path**
   - Verified Plus plan (premium_100) upgrade flow
   - Ensured proper tier validation
   - Fixed payment amount handling ($5/month)

### Testing Checklist

#### 1. Environment Setup
- [ ] Set `VITE_PAYPAL_CLIENT_ID` in `.env` file
- [ ] Set `VITE_PAYPAL_ENVIRONMENT=live` (or `sandbox` for testing)
- [ ] Restart dev server after setting environment variables

#### 2. Test Upgrade Flow
- [ ] Go to Dashboard
- [ ] Add 10+ people (or be at limit)
- [ ] Click "Upgrade" button
- [ ] Verify UpgradeDialog shows Plus plan ($5/mo)
- [ ] Click "Upgrade to Plus"
- [ ] Verify redirects to `/payment?tier=premium_100`

#### 3. Test Payment Page
- [ ] Verify payment page loads
- [ ] Check browser console for PayPal SDK loading messages
- [ ] Verify PayPal buttons appear (should show within 1-2 seconds)
- [ ] Check that payment methods are shown:
  - PayPal button (always visible)
  - Google Pay (if on Android/Chrome)
  - Apple Pay (if on iOS/Safari)
  - Credit card option (always available)

#### 4. Test Payment Processing
- [ ] Click PayPal button
- [ ] Complete PayPal checkout
- [ ] Verify payment is captured
- [ ] Check that subscription tier updates to `premium_100`
- [ ] Verify user can now add more than 10 people

#### 5. Test Error Handling
- [ ] Cancel payment → Should show cancel message
- [ ] Test with invalid Client ID → Should show error
- [ ] Test network error → Should show error message

### Debugging

#### Check Browser Console
Look for these messages:
- `Loading PayPal SDK with config:` - Confirms SDK is loading
- `Creating PayPal order for:` - Confirms order creation
- `PayPal order created:` - Confirms order ID
- `PayPal payment approved:` - Confirms payment approval
- `Verifying payment:` - Confirms verification process

#### Common Issues

1. **PayPal buttons not showing**
   - Check `VITE_PAYPAL_CLIENT_ID` is set in `.env`
   - Check browser console for errors
   - Verify Client ID is correct (not placeholder)
   - Check network tab for PayPal SDK loading

2. **Payment not verifying**
   - Check sessionStorage has `pending_tier` and `pending_user_id`
   - Verify database allows `premium_100` tier
   - Check Supabase logs for errors

3. **Plus plan not activating**
   - Verify `premium_100` is in database constraint
   - Check user profile updates correctly
   - Verify limit increases to 100

### Environment Variables Required

```bash
# Required
VITE_PAYPAL_CLIENT_ID=AeDLuCnhyqyO7Hdy5tCOs8xITay3dGID_0qgIyfU650ZoOIYDKuGTyfPjOITRzpwcEoGeNMKHkrGlsz4
VITE_PAYPAL_ENVIRONMENT=live

# Optional (for fallback)
VITE_PAYPAL_EMAIL=your-paypal@email.com
```

### Payment Methods Supported

✅ **PayPal** - Always available
✅ **Credit/Debit Cards** - Visa, Mastercard, Amex, Discover
✅ **Google Pay** - Android/Chrome (auto-detected)
✅ **Apple Pay** - iOS/Safari (auto-detected)
✅ **Venmo** - US only (if enabled)
✅ **Pay Later** - Selected regions

### Plus Plan ($5/month) Flow

1. User has 10+ people → Sees upgrade banner
2. Clicks "Upgrade" → Opens UpgradeDialog
3. Sees Plus plan ($5/mo, up to 100 people)
4. Clicks "Upgrade to Plus" → Redirects to payment page
5. Payment page loads PayPal SDK
6. User selects payment method (PayPal, Google Pay, Apple Pay, etc.)
7. Completes payment → Subscription activates
8. User can now add up to 100 people

### Files Updated

- ✅ `src/pages/PaymentPageNew.tsx` - Fixed PayPal SDK initialization
- ✅ `src/hooks/usePayment.tsx` - Fixed imports
- ✅ Added comprehensive error handling
- ✅ Added console logging for debugging

### Next Steps

1. Set environment variables
2. Restart dev server
3. Test the complete flow
4. Check browser console for any errors
5. Verify payments are received in PayPal account

