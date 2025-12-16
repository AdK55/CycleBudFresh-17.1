# Payment System Deployment Guide

Complete step-by-step guide to deploy the payment system to production.

---

## 🔴 Critical Steps (Required Before Production)

### Step 1: Run Database Migration

1. Go to **Supabase Dashboard > SQL Editor**
2. Open the migration file: `supabase/migrations/20250122000000_add_subscription_metadata.sql`
3. Copy the entire SQL content
4. Paste into SQL Editor
5. Click **Run**
6. Verify migration succeeded

**Also run:**
- `supabase/migrations/20250123000000_create_audit_logs.sql` (for audit logging)

---

### Step 2: Create Stripe Products

1. Go to [Stripe Dashboard > Products](https://dashboard.stripe.com/products)
2. Click **"Add product"**

#### Create Standard Plan:
- **Name:** `Standard Plan`
- **Description:** `Up to 10 people`
- **Pricing:** 
  - Price: `$1.00`
  - Billing period: `Monthly` (recurring)
- Click **Save product**
- **Copy the Price ID** (starts with `price_`)

#### Create Plus Plan:
- **Name:** `Plus Plan`
- **Description:** `Up to 30 people`
- **Pricing:**
  - Price: `$5.00`
  - Billing period: `Monthly` (recurring)
- Click **Save product**
- **Copy the Price ID** (starts with `price_`)

**Note:** Forever plan doesn't need a product (uses inline pricing)

---

### Step 3: Set Environment Variables

#### In Supabase Dashboard (Edge Functions Secrets):

1. Go to **Project Settings > Edge Functions > Secrets**
2. Add/verify these secrets:

```bash
STRIPE_SECRET_KEY=sk_live_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx
STRIPE_PRICE_ID_PREMIUM_10=price_xxxxx
STRIPE_PRICE_ID_PREMIUM_100=price_xxxxx
```

#### In Your Deployment Platform (.env or environment variables):

```bash
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_xxxxx
```

---

### Step 4: Configure Stripe Webhook

1. Go to [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
2. Click **"Add endpoint"**
3. **Endpoint URL:** `https://your-project-ref.supabase.co/functions/v1/stripe-webhook`
   - Replace `your-project-ref` with your Supabase project reference
4. **Description:** `CycleBud Payment Webhook`
5. **Events to send:**
   - ✅ `checkout.session.completed`
   - ✅ `customer.subscription.updated`
   - ✅ `customer.subscription.deleted`
   - ✅ `invoice.payment_succeeded`
   - ✅ `invoice.payment_failed`
6. Click **"Add endpoint"**
7. **Copy the "Signing secret"** (starts with `whsec_`)
8. Set it as `STRIPE_WEBHOOK_SECRET` in Supabase secrets

---

### Step 5: Deploy Edge Functions

Using Supabase CLI:

```bash
# Deploy all payment functions
supabase functions deploy create-checkout-session
supabase functions deploy verify-checkout-session
supabase functions deploy cancel-subscription
supabase functions deploy stripe-webhook
supabase functions deploy update-subscription
supabase functions deploy create-customer-portal-session
supabase functions deploy log-audit-event
supabase functions deploy handle-dispute
```

Or deploy all at once:
```bash
supabase functions deploy
```

---

## 🟡 Recommended Steps (For Full Functionality)

### Step 6: Configure Email Service (Optional)

Choose one email provider:

#### Option A: SendGrid
1. Sign up at [SendGrid](https://sendgrid.com)
2. Get API key
3. Set in Supabase secrets:
   - `EMAIL_PROVIDER=sendgrid`
   - `EMAIL_API_KEY=SG.xxxxx`
   - `EMAIL_FROM=noreply@yourdomain.com`

#### Option B: Resend
1. Sign up at [Resend](https://resend.com)
2. Get API key
3. Set in Supabase secrets:
   - `EMAIL_PROVIDER=resend`
   - `EMAIL_API_KEY=re_xxxxx`
   - `EMAIL_FROM=noreply@yourdomain.com`

#### Option C: AWS SES
1. Configure AWS SES
2. Set in Supabase secrets:
   - `EMAIL_PROVIDER=ses`
   - `EMAIL_API_KEY=your-aws-key`
   - `AWS_REGION=us-east-1`

---

### Step 7: Test Payment Flows

#### Test Standard Plan ($1/month):
1. Go to upgrade dialog
2. Select "Standard"
3. Complete checkout with test card: `4242 4242 4242 4242`
4. Verify:
   - ✅ Subscription activates
   - ✅ Tier = `premium_10`
   - ✅ Limit = 10 people
   - ✅ Payment appears in history

#### Test Plus Plan ($5/month):
1. Same as above but select "Plus"
2. Verify:
   - ✅ Tier = `premium_100`
   - ✅ Limit = 30 people

#### Test Forever Plan ($69 one-time):
1. Select "Forever"
2. Complete payment
3. Verify:
   - ✅ Tier = `forever`
   - ✅ Limit = 10 people
   - ✅ No subscription created
   - ✅ One-time payment only

#### Test Webhook:
1. Use Stripe CLI: `stripe listen --forward-to localhost:54321/functions/v1/stripe-webhook`
2. Trigger test events
3. Verify database updates

---

## ✅ Verification Checklist

Before going live, verify:

- [ ] Database migration executed successfully
- [ ] Stripe products created (Standard and Plus)
- [ ] All environment variables set
- [ ] Webhook endpoint configured
- [ ] All Edge Functions deployed
- [ ] Test payments work for all three plans
- [ ] Webhook events are received
- [ ] Subscription cancellation works
- [ ] Payment history displays correctly
- [ ] Tier limits are enforced
- [ ] Error recovery works (retry verification)
- [ ] Test mode banner shows in development
- [ ] Customer portal accessible (if implemented)

---

## 🚨 Production Checklist

Before enabling live payments:

- [ ] Switch from test keys to live keys
- [ ] Update `STRIPE_SECRET_KEY` to live key (`sk_live_...`)
- [ ] Update `VITE_STRIPE_PUBLISHABLE_KEY` to live key (`pk_live_...`)
- [ ] Verify webhook uses live endpoint
- [ ] Test with small real payment
- [ ] Monitor Stripe Dashboard for events
- [ ] Check error logs
- [ ] Verify email notifications work (if configured)

---

## 📚 Additional Resources

- [Stripe Dashboard](https://dashboard.stripe.com)
- [Supabase Dashboard](https://supabase.com/dashboard)
- [Stripe Webhooks Guide](https://stripe.com/docs/webhooks)
- [Stripe Testing](https://stripe.com/docs/testing)

---

**After completing these steps, your payment system will be fully operational!** 🎉

