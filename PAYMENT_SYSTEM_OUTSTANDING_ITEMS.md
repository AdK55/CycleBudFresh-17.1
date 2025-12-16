# Payment System - Outstanding Items & TODO List

**Last Updated:** January 2025  
**Status:** Core functionality complete, enhancements pending

---

## 🔴 Critical / High Priority Items

### 1. **Run Database Migration** ⚠️ REQUIRED
**Status:** Migration file created but not yet executed  
**File:** `supabase/migrations/20250122000000_add_subscription_metadata.sql`

**Action Required:**
```sql
-- Run this migration in Supabase Dashboard > SQL Editor
-- Adds subscription metadata columns to profiles table
-- Creates indexes for better performance
```

**Impact:** Without this migration, subscription status tracking won't work properly.

---

### 2. **Create Stripe Products** ⚠️ REQUIRED
**Status:** Code ready, Stripe products not created

**Action Required:**
1. **Standard Plan ($1/month):**
   - Create in Stripe Dashboard > Products
   - Set price to $1.00/month (recurring)
   - Copy Price ID
   - Set `STRIPE_PRICE_ID_PREMIUM_10` secret

2. **Plus Plan ($5/month):**
   - Create in Stripe Dashboard > Products
   - Set price to $5.00/month (recurring)
   - Copy Price ID
   - Set `STRIPE_PRICE_ID_PREMIUM_100` secret

3. **Forever Plan ($69 one-time):**
   - ✅ No Stripe product needed (uses inline pricing)

**Impact:** Payment checkout won't work without Price IDs.

---

### 3. **Configure Stripe Webhook** ⚠️ REQUIRED
**Status:** Webhook handler exists, endpoint not configured

**Action Required:**
1. Go to [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
2. Add endpoint: `https://your-project.supabase.co/functions/v1/stripe-webhook`
3. Select events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
4. Copy webhook signing secret
5. Set `STRIPE_WEBHOOK_SECRET` in Supabase secrets

**Impact:** Automatic subscription updates won't work without webhook.

---

## 🟡 Medium Priority Items

### 4. **Email Notifications** 📧
**Status:** Code structure exists, email service not integrated

**Outstanding Work:**
- [ ] Integrate email service (SendGrid, Resend, AWS SES, etc.)
- [ ] Send receipt emails after successful payment
- [ ] Send notification emails for failed payments
- [ ] Send cancellation confirmation emails
- [ ] Configure email templates

**Files to Update:**
- `supabase/functions/stripe-webhook/index.ts` (line 255: TODO comment)
- `supabase/functions/send-receipt/index.ts` (needs email service integration)

**Estimated Effort:** 2-4 hours

---

### 5. **Subscription Upgrade/Downgrade** 🔄
**Status:** Not implemented

**Outstanding Work:**
- [ ] Allow users to upgrade existing subscription
- [ ] Allow users to downgrade existing subscription
- [ ] Handle prorated billing
- [ ] Update Stripe subscription items
- [ ] Update database accordingly
- [ ] Add UI for plan changes

**Estimated Effort:** 4-6 hours

---

### 6. **Payment Analytics & Reporting** 📊
**Status:** Not implemented

**Outstanding Work:**
- [ ] Create admin dashboard for payment metrics
- [ ] Track conversion rates
- [ ] Monitor failed payments
- [ ] Revenue reporting
- [ ] Subscription churn analysis
- [ ] Payment method analytics

**Estimated Effort:** 6-8 hours

---

### 7. **Payment Method Management** 💳
**Status:** Not implemented

**Outstanding Work:**
- [ ] Integrate Stripe Customer Portal
- [ ] Allow users to update payment methods
- [ ] Show saved payment methods
- [ ] Set default payment method
- [ ] Handle payment method updates

**Estimated Effort:** 3-4 hours

---

## 🟢 Low Priority / Nice-to-Have Items

### 8. **Test Mode Indicators** 🧪
**Status:** Not implemented

**Outstanding Work:**
- [ ] Show "TEST MODE" banner in development
- [ ] Disable payments in test mode for production builds
- [ ] Add environment-based UI indicators
- [ ] Warn users when in test mode

**Estimated Effort:** 1-2 hours

---

### 9. **Automated Testing** ✅
**Status:** No tests exist

**Outstanding Work:**
- [ ] Unit tests for payment hooks
- [ ] Integration tests for Edge Functions
- [ ] E2E tests for payment flow
- [ ] Webhook handler tests
- [ ] Test data cleanup utilities

**Estimated Effort:** 8-12 hours

---

### 10. **Enhanced Error Handling** 🛡️
**Status:** Basic error handling exists, can be improved

**Outstanding Work:**
- [ ] Add retry logic with exponential backoff
- [ ] Better error messages for users
- [ ] Error logging service integration
- [ ] Admin error dashboard
- [ ] Automatic error recovery

**Estimated Effort:** 3-4 hours

---

### 11. **Payment Dispute Handling** ⚖️
**Status:** Not implemented

**Outstanding Work:**
- [ ] Handle Stripe chargebacks
- [ ] Process refunds
- [ ] Dispute resolution workflow
- [ ] Admin tools for dispute management

**Estimated Effort:** 4-6 hours

---

### 12. **Audit Logging** 📝
**Status:** Basic logging exists, audit trail not implemented

**Outstanding Work:**
- [ ] Log all payment operations
- [ ] Store audit trail in database
- [ ] Track who made changes
- [ ] Enable compliance reporting
- [ ] Export audit logs

**Estimated Effort:** 3-4 hours

---

### 13. **PayPal Table Cleanup** 🧹
**Status:** Legacy PayPal tables exist but not used

**Outstanding Work:**
- [ ] Review if historical PayPal data needs to be preserved
- [ ] Create migration to remove unused PayPal columns
- [ ] Clean up legacy payment_intents table if not needed
- [ ] Update documentation

**Estimated Effort:** 1-2 hours

---

## 📋 Deployment Checklist

### Before Going Live:

- [ ] **Run database migration** (`20250122000000_add_subscription_metadata.sql`)
- [ ] **Create Stripe products** (Standard and Plus)
- [ ] **Set environment variables:**
  - [ ] `STRIPE_PRICE_ID_PREMIUM_10`
  - [ ] `STRIPE_PRICE_ID_PREMIUM_100`
  - [ ] `STRIPE_WEBHOOK_SECRET`
- [ ] **Configure Stripe webhook endpoint**
- [ ] **Test all three payment flows:**
  - [ ] Standard ($1/month)
  - [ ] Plus ($5/month)
  - [ ] Forever ($69 one-time)
- [ ] **Verify webhook events are received**
- [ ] **Test subscription cancellation** (both immediate and end-of-period)
- [ ] **Verify payment history displays correctly**
- [ ] **Check tier limits are enforced** (1, 10, 30, 10)
- [ ] **Test error recovery** (retry verification)

---

## 🎯 Recommended Implementation Order

### Phase 1: Critical (Do First)
1. Run database migration
2. Create Stripe products
3. Configure webhook
4. Test all payment flows

### Phase 2: Important (Do Soon)
5. Email notifications
6. Subscription upgrade/downgrade
7. Payment analytics

### Phase 3: Enhancements (Do When Possible)
8. Payment method management
9. Automated testing
10. Enhanced error handling
11. Audit logging

### Phase 4: Nice-to-Have
12. Test mode indicators
13. Payment dispute handling
14. PayPal cleanup

---

## 📊 Progress Summary

### ✅ Completed (12 items)
1. ✅ Fixed tier limit inconsistency
2. ✅ Added webhook secret validation
3. ✅ Store subscription IDs
4. ✅ Added idempotency protection
5. ✅ Payment history component
6. ✅ Invoice handling for failed payments
7. ✅ Improved cancellation logic
8. ✅ Error recovery mechanisms
9. ✅ Environment variable validation
10. ✅ Database indexes
11. ✅ Subscription status tracking
12. ✅ Updated database schema

### ⚠️ Required Before Production (3 items)
1. ⚠️ Run database migration
2. ⚠️ Create Stripe products
3. ⚠️ Configure Stripe webhook

### 📋 Outstanding Enhancements (11 items)
4. Email notifications
5. Subscription upgrade/downgrade
6. Payment analytics
7. Payment method management
8. Test mode indicators
9. Automated testing
10. Enhanced error handling
11. Payment dispute handling
12. Audit logging
13. PayPal cleanup

---

## 🔗 Related Documentation

- `PAYMENT_SYSTEM_REVIEW_RECOMMENDATIONS.md` - Full review with all recommendations
- `PAYMENT_SYSTEM_IMPROVEMENTS_COMPLETE.md` - Completed improvements
- `STRIPE_PRODUCTS_VERIFICATION.md` - Product setup guide
- `PRODUCT_SETUP_CHECKLIST.md` - Quick setup checklist
- `SUPABASE_ENVIRONMENT_VARIABLES.md` - Environment variables guide

---

**Next Steps:**
1. Complete the 3 critical items above
2. Test thoroughly
3. Deploy to production
4. Implement enhancements as needed

