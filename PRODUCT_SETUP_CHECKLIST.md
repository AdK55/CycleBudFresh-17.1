# Product Setup Checklist - All Three Products

Quick checklist to ensure all three pricing products are working correctly.

---

## ✅ Product Configuration Status

### 1. Standard Plan - $1/month
- [ ] **Stripe Product Created**
  - Name: "Standard Plan"
  - Price: $1.00/month (recurring)
  - Status: Active
  
- [ ] **Environment Variable Set**
  - Variable: `STRIPE_PRICE_ID_PREMIUM_10`
  - Value: `price_xxxxx` (from Stripe Dashboard)
  - Location: Supabase Dashboard > Edge Functions > Secrets

- [ ] **Code Verification**
  - ✅ Tier code: `premium_10`
  - ✅ Price: $1 (verified in `cycle-utils.ts`)
  - ✅ Limit: 10 people
  - ✅ Type: Subscription

### 2. Plus Plan - $5/month
- [ ] **Stripe Product Created**
  - Name: "Plus Plan"
  - Price: $5.00/month (recurring)
  - Status: Active
  
- [ ] **Environment Variable Set**
  - Variable: `STRIPE_PRICE_ID_PREMIUM_100`
  - Value: `price_xxxxx` (from Stripe Dashboard)
  - Location: Supabase Dashboard > Edge Functions > Secrets

- [ ] **Code Verification**
  - ✅ Tier code: `premium_100`
  - ✅ Price: $5 (verified in `cycle-utils.ts`)
  - ✅ Limit: 30 people
  - ✅ Type: Subscription

### 3. Forever Plan - $69 one-time
- [ ] **No Stripe Product Needed**
  - Uses inline pricing in code
  - No Price ID required
  
- [ ] **Code Verification**
  - ✅ Tier code: `forever`
  - ✅ Price: $69 (hardcoded as 6900 cents)
  - ✅ Limit: 10 people
  - ✅ Type: One-time payment (NOT subscription)

---

## 🔧 Setup Instructions

### Step 1: Create Stripe Products

1. Go to [Stripe Dashboard > Products](https://dashboard.stripe.com/products)

2. **Create Standard Plan:**
   - Click "Add product"
   - Name: `Standard Plan`
   - Description: `Up to 10 people`
   - Pricing model: `Standard pricing`
   - Price: `$1.00`
   - Billing period: `Monthly`
   - Click "Save product"
   - **Copy the Price ID** (starts with `price_`)

3. **Create Plus Plan:**
   - Click "Add product"
   - Name: `Plus Plan`
   - Description: `Up to 30 people`
   - Pricing model: `Standard pricing`
   - Price: `$5.00`
   - Billing period: `Monthly`
   - Click "Save product"
   - **Copy the Price ID** (starts with `price_`)

4. **Forever Plan:**
   - ❌ **No product needed!** It uses inline pricing.

### Step 2: Set Environment Variables

Using Supabase CLI:
```bash
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_xxxxx
supabase secrets set STRIPE_PRICE_ID_PREMIUM_100=price_xxxxx
```

Or using Supabase Dashboard:
1. Go to **Project Settings > Edge Functions > Secrets**
2. Add `STRIPE_PRICE_ID_PREMIUM_10` with your Price ID
3. Add `STRIPE_PRICE_ID_PREMIUM_100` with your Price ID

### Step 3: Verify Configuration

Check that all secrets are set:
```bash
supabase secrets list
```

Should show:
- ✅ `STRIPE_SECRET_KEY`
- ✅ `STRIPE_WEBHOOK_SECRET`
- ✅ `STRIPE_PRICE_ID_PREMIUM_10`
- ✅ `STRIPE_PRICE_ID_PREMIUM_100`

---

## 🧪 Testing Each Product

### Test Standard Plan ($1/month):
1. Go to upgrade dialog
2. Click "Upgrade to Standard"
3. Complete checkout
4. Verify:
   - ✅ Redirects to Stripe Checkout
   - ✅ Shows $1.00/month
   - ✅ Payment completes
   - ✅ User tier = `premium_10`
   - ✅ Limit = 10 people
   - ✅ Subscription created in Stripe

### Test Plus Plan ($5/month):
1. Go to upgrade dialog
2. Click "Upgrade to Plus"
3. Complete checkout
4. Verify:
   - ✅ Redirects to Stripe Checkout
   - ✅ Shows $5.00/month
   - ✅ Payment completes
   - ✅ User tier = `premium_100`
   - ✅ Limit = 30 people
   - ✅ Subscription created in Stripe

### Test Forever Plan ($69 one-time):
1. Go to upgrade dialog
2. Click "Buy the app"
3. Complete checkout
4. Verify:
   - ✅ Redirects to Stripe Checkout
   - ✅ Shows $69.00 one-time
   - ✅ Payment completes
   - ✅ User tier = `forever`
   - ✅ Limit = 10 people
   - ✅ NO subscription created (one-time only)
   - ✅ No recurring charges

---

## 📊 Price Verification

Current prices in code (verified):
```typescript
premium_10:  $1.00/month   ✅
premium_100: $5.00/month   ✅
forever:     $69.00 once   ✅
```

---

## ⚠️ Common Issues

### Issue: "Missing price ID for tier"
**Solution:** 
- Verify `STRIPE_PRICE_ID_PREMIUM_10` and `STRIPE_PRICE_ID_PREMIUM_100` are set
- Check Price IDs are correct (copy from Stripe Dashboard)

### Issue: Forever plan shows as subscription
**Solution:**
- Already fixed! Forever uses `mode: "payment"` (one-time)
- No subscription is created for Forever plan

### Issue: Plus plan shows wrong limit
**Solution:**
- Verify limit is 30 in code
- Check `cycle-utils.ts` line 136

---

## ✅ Final Checklist

Before going live, verify:

- [ ] All three products work in test mode
- [ ] Prices match: $1, $5, $69
- [ ] Standard creates monthly subscription
- [ ] Plus creates monthly subscription
- [ ] Forever is one-time payment only
- [ ] User limits are correct (10, 100, 10)
- [ ] Webhooks process all three correctly
- [ ] Database updates correctly for all three
- [ ] Payment history records all three

---

**All three products are properly configured in code!** 🎉

Just need to:
1. Create Standard & Plus products in Stripe
2. Set the two Price ID environment variables
3. Test all three checkout flows

