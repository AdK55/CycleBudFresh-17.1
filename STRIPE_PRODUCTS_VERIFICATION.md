# Stripe Products Verification & Setup Guide

This document ensures all three pricing products are correctly configured and working.

---

## 📦 Products Overview

| Product | Tier Code | Price | Type | Stripe Configuration |
|---------|-----------|-------|------|---------------------|
| **Standard** | `premium_10` | $1/month | Subscription | Requires Price ID |
| **Plus** | `premium_100` | $5/month | Subscription | Requires Price ID |
| **Forever** | `forever` | $69 one-time | One-time Payment | Inline price_data |

---

## ✅ Product 1: Standard Plan ($1/month)

### Configuration Status:
- ✅ **Tier Code:** `premium_10`
- ✅ **Price:** $1.00/month
- ✅ **Type:** Recurring subscription
- ✅ **Limit:** 10 people
- ✅ **Code Implementation:** Complete

### Stripe Setup Required:

1. **Create Product in Stripe Dashboard:**
   - Go to [Stripe Dashboard > Products](https://dashboard.stripe.com/products)
   - Click "Add product"
   - Name: `Standard Plan`
   - Description: `Up to 10 people`
   - Pricing: `$1.00 USD` per month (recurring)
   - Billing period: `Monthly`

2. **Get Price ID:**
   - After creating, copy the Price ID (starts with `price_`)
   - Example: `price_1ABC123xyz...`

3. **Set Environment Variable:**
   ```bash
   supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_xxxxx
   ```

### Code Verification:
- ✅ Validated in `create-checkout-session/index.ts` (line 30)
- ✅ Used in checkout session creation (line 166)
- ✅ Handled in webhook (line 141)
- ✅ Tier limit: 10 people (verified in `cycle-utils.ts`)

---

## ✅ Product 2: Plus Plan ($5/month)

### Configuration Status:
- ✅ **Tier Code:** `premium_100`
- ✅ **Price:** $5.00/month
- ✅ **Type:** Recurring subscription
- ✅ **Limit:** 30 people
- ✅ **Code Implementation:** Complete

### Stripe Setup Required:

1. **Create Product in Stripe Dashboard:**
   - Go to [Stripe Dashboard > Products](https://dashboard.stripe.com/products)
   - Click "Add product"
   - Name: `Plus Plan`
   - Description: `Up to 30 people`
   - Pricing: `$5.00 USD` per month (recurring)
   - Billing period: `Monthly`

2. **Get Price ID:**
   - After creating, copy the Price ID (starts with `price_`)
   - Example: `price_1DEF456abc...`

3. **Set Environment Variable:**
   ```bash
   supabase secrets set STRIPE_PRICE_ID_PREMIUM_100=price_xxxxx
   ```

### Code Verification:
- ✅ Validated in `create-checkout-session/index.ts` (line 31)
- ✅ Used in checkout session creation (line 166)
- ✅ Handled in webhook (line 143)
- ✅ Tier limit: 30 people (verified in `cycle-utils.ts` line 136)

---

## ✅ Product 3: Forever Plan ($69 one-time)

### Configuration Status:
- ✅ **Tier Code:** `forever`
- ✅ **Price:** $69.00 one-time
- ✅ **Type:** One-time payment (NOT a subscription)
- ✅ **Limit:** 10 people
- ✅ **Code Implementation:** Complete

### Stripe Setup Required:

**No Stripe Product/Price creation needed!** The Forever plan uses inline `price_data` in the checkout session, so it doesn't require a pre-created Stripe product.

### Code Verification:
- ✅ Handled as one-time payment (line 110: `isOneTime = tier === 'forever'`)
- ✅ Uses `mode: "payment"` instead of `mode: "subscription"` (line 117)
- ✅ Price hardcoded: $69.00 (6900 cents) (line 157)
- ✅ Product name: "Forever Plan - Buy the App" (line 154)
- ✅ Description: "One-time payment for lifetime access (Up to 10 people)" (line 155)
- ✅ Tier limit: 10 people (verified in `cycle-utils.ts` line 137)

---

## 🔍 Verification Checklist

### For Standard Plan ($1/month):
- [ ] Product created in Stripe Dashboard
- [ ] Price set to $1.00/month (recurring)
- [ ] Price ID copied (starts with `price_`)
- [ ] `STRIPE_PRICE_ID_PREMIUM_10` set in Supabase secrets
- [ ] Test checkout session creation
- [ ] Verify subscription activates correctly
- [ ] Check webhook receives `checkout.session.completed`
- [ ] Confirm user limit is 10 people

### For Plus Plan ($5/month):
- [ ] Product created in Stripe Dashboard
- [ ] Price set to $5.00/month (recurring)
- [ ] Price ID copied (starts with `price_`)
- [ ] `STRIPE_PRICE_ID_PREMIUM_100` set in Supabase secrets
- [ ] Test checkout session creation
- [ ] Verify subscription activates correctly
- [ ] Check webhook receives `checkout.session.completed`
- [ ] Confirm user limit is 30 people

### For Forever Plan ($69 one-time):
- [ ] No Stripe product creation needed (uses inline pricing)
- [ ] Test checkout session creation
- [ ] Verify one-time payment processes correctly
- [ ] Check webhook receives `checkout.session.completed` with `mode: "payment"`
- [ ] Confirm user limit is 10 people
- [ ] Verify tier is set to `forever` in database
- [ ] Confirm no subscription is created (one-time only)

---

## 🧪 Testing Each Product

### Test Standard Plan:
```bash
# 1. Create checkout session
curl -X POST https://your-project.supabase.co/functions/v1/create-checkout-session \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"tier": "premium_10", "userId": "user-id", ...}'

# 2. Complete payment in Stripe Checkout
# 3. Verify webhook receives event
# 4. Check database: subscription_tier = 'premium_10'
# 5. Verify limit is 10 people
```

### Test Plus Plan:
```bash
# Same as above but with tier: "premium_100"
# Verify limit is 100 people (not 30!)
```

### Test Forever Plan:
```bash
# Same as above but with tier: "forever"
# Verify:
# - No subscription created
# - One-time payment only
# - subscription_tier = 'forever'
# - Limit is 10 people
```

---

## 🔧 Code Locations

### Standard & Plus Plans (Subscriptions):
- **Checkout Creation:** `supabase/functions/create-checkout-session/index.ts` (lines 29-31, 163-175)
- **Webhook Handling:** `supabase/functions/stripe-webhook/index.ts` (lines 141-143)
- **Tier Definitions:** `src/lib/cycle-utils.ts` (lines 135-136)

### Forever Plan (One-time):
- **Checkout Creation:** `supabase/functions/create-checkout-session/index.ts` (lines 110, 147-161)
- **Webhook Handling:** `supabase/functions/stripe-webhook/index.ts` (line 52: handles both modes)
- **Tier Definition:** `src/lib/cycle-utils.ts` (line 137)

---

## ⚠️ Common Issues & Fixes

### Issue 1: Standard/Plus plans not working
**Symptom:** Error "Missing price ID for tier"
**Fix:** 
- Verify `STRIPE_PRICE_ID_PREMIUM_10` and `STRIPE_PRICE_ID_PREMIUM_100` are set
- Check Price IDs are correct in Stripe Dashboard
- Ensure products are active in Stripe

### Issue 2: Forever plan creates subscription
**Symptom:** Forever plan shows as recurring
**Fix:**
- Verify `isOneTime = tier === 'forever'` logic (line 110)
- Check `mode: isOneTime ? "payment" : "subscription"` (line 117)
- Ensure webhook handles `mode === "payment"` correctly

### Issue 3: Wrong prices displayed
**Symptom:** Prices don't match $1, $5, $69
**Fix:**
- Check `SUBSCRIPTION_TIERS` in `cycle-utils.ts` (lines 135-137)
- Verify Stripe Price IDs have correct amounts
- For Forever: check `unit_amount: 6900` (line 157) = $69.00

### Issue 4: Wrong user limits
**Symptom:** Plus plan shows wrong limit
**Fix:**
- Verify `premium_100` limit is 30 in `cycle-utils.ts` (line 136)
- Check `getSubscriptionLimit()` returns 30 for `premium_100` (line 142)

---

## 📊 Price Verification

### Current Prices (Verified):
```typescript
// From src/lib/cycle-utils.ts
premium_10:  { price: 1,  description: 'Up to 10 people' }   // $1/month ✅
premium_100: { price: 5,  description: 'Up to 30 people' }   // $5/month ✅
forever:     { price: 69, description: 'Up to 10 people' }    // $69 one-time ✅
```

### Stripe Configuration:
- **Standard:** Must match $1.00/month in Stripe Dashboard
- **Plus:** Must match $5.00/month in Stripe Dashboard
- **Forever:** Hardcoded as 6900 cents = $69.00 (no Stripe product needed)

---

## ✅ Final Verification Steps

1. **Check Environment Variables:**
   ```bash
   supabase secrets list
   ```
   Should show:
   - `STRIPE_SECRET_KEY`
   - `STRIPE_WEBHOOK_SECRET`
   - `STRIPE_PRICE_ID_PREMIUM_10`
   - `STRIPE_PRICE_ID_PREMIUM_100`

2. **Verify Stripe Products:**
   - Go to [Stripe Dashboard > Products](https://dashboard.stripe.com/products)
   - Confirm Standard ($1/month) exists
   - Confirm Plus ($5/month) exists
   - Forever doesn't need a product (uses inline pricing)

3. **Test Each Product:**
   - Test Standard checkout → Verify $1/month subscription
   - Test Plus checkout → Verify $5/month subscription
   - Test Forever checkout → Verify $69 one-time payment

4. **Check Database:**
   - After each test, verify `subscription_tier` is set correctly
   - Verify user limits match expectations

---

## 🎯 Summary

All three products are properly configured in code:

✅ **Standard ($1/month):** Uses Stripe Price ID, subscription mode  
✅ **Plus ($5/month):** Uses Stripe Price ID, subscription mode  
✅ **Forever ($69 one-time):** Uses inline pricing, payment mode  

**Action Required:**
1. Create Standard and Plus products in Stripe Dashboard
2. Set `STRIPE_PRICE_ID_PREMIUM_10` and `STRIPE_PRICE_ID_PREMIUM_100` secrets
3. Test all three checkout flows
4. Verify webhooks process correctly

The Forever plan requires no Stripe product setup - it's fully configured in code! 🎉

