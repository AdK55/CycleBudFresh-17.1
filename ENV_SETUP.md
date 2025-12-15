# Environment Variables Setup Guide

## 📝 Setup Instructions

### 1. Create `.env` File

Create a `.env` file in the project root:

```bash
# Copy from .env.example if it exists
cp .env.example .env
```

### 2. Update `.env` File

Open `.env` and update with your actual values:

```bash
# Supabase Configuration (Required)
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_key

# Stripe Configuration (Required for payments)
VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

**⚠️ Important**: 
- Never commit `.env` file to git (it's in `.gitignore`)
- Use `pk_test_...` for test mode, `pk_live_...` for production
- Get your keys from Stripe Dashboard → Developers → API keys

### 3. Set Supabase Secrets (Server-Side)

Go to **Supabase Dashboard** → **Project Settings** → **Edge Functions** → **Secrets**:

```bash
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_webhook_signing_secret
STRIPE_PRICE_ID_PREMIUM_10=your_price_id_for_standard_plan
STRIPE_PRICE_ID_PREMIUM_100=your_price_id_for_plus_plan
```

**⚠️ Important**: 
- Secret keys must be in Supabase Secrets, NOT in `.env`
- Use `sk_test_...` for test mode, `sk_live_...` for production
- Get webhook secret from Stripe Dashboard → Developers → Webhooks

## 🔐 Stripe Setup

To complete Stripe integration:

1. Create a Stripe account at https://stripe.com
2. Get your API keys from Dashboard → Developers → API keys
3. Create Products and Prices:
   - **Standard Plan**: $1/month subscription
   - **Plus Plan**: $5/month subscription
4. Copy the Price IDs for each plan
5. Configure webhook endpoint (see STRIPE_MIGRATION_COMPLETE.md)

## 🚀 Deployment

### For Vercel/Netlify/etc:

Set these environment variables in your deployment platform:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_STRIPE_PUBLISHABLE_KEY`
- All other `VITE_*` variables

### For Supabase Edge Functions:

Set secrets in Supabase Dashboard:
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_ID_PREMIUM_10`
- `STRIPE_PRICE_ID_PREMIUM_100`

## ✅ Verification

After setting up:
1. Restart your dev server (`npm run dev`)
2. Check browser console for any errors
3. Test payment flow (use Stripe test mode first)

## 📚 Related Files

- `STRIPE_MIGRATION_COMPLETE.md` - Complete Stripe setup guide
- `PAYMENT_INTEGRATION.md` - Payment integration details
