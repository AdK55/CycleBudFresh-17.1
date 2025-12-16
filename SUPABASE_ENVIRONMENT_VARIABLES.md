# Supabase Environment Variables - Complete List

This document lists all valid environment variable names used in the CycleBud payment system.

---

## 🔐 Supabase Edge Functions (Server-Side Secrets)

These are set in the **Supabase Dashboard > Project Settings > Edge Functions > Secrets**

### Required Secrets:

| Variable Name | Description | Where to Get It |
|-------------|-------------|----------------|
| `STRIPE_SECRET_KEY` | Stripe API secret key | [Stripe Dashboard > API Keys](https://dashboard.stripe.com/apikeys) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks) |
| `STRIPE_PRICE_ID_PREMIUM_10` | Stripe Price ID for Standard plan ($1/mo) | [Stripe Dashboard > Products](https://dashboard.stripe.com/products) |
| `STRIPE_PRICE_ID_PREMIUM_100` | Stripe Price ID for Plus plan ($5/mo) | [Stripe Dashboard > Products](https://dashboard.stripe.com/products) |

### Automatically Injected (No need to set manually):

| Variable Name | Description | Notes |
|-------------|-------------|-------|
| `SUPABASE_URL` | Your Supabase project URL | Automatically available in Edge Functions |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key for admin operations | Automatically available in Edge Functions |

**Note:** `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are automatically injected by Supabase, but the code validates they exist for safety.

---

## 💻 Client-Side Environment Variables (.env file)

These are set in your **`.env`** file in the project root (for local development) or in your **deployment platform** (Vercel, Netlify, etc.)

### Required Variables:

| Variable Name | Description | Example |
|-------------|-------------|---------|
| `VITE_SUPABASE_URL` | Your Supabase project URL | `https://xxxxx.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/public key | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |

### Optional Variables:

| Variable Name | Description | Example |
|-------------|-------------|---------|
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (client-side) | `pk_live_51SefhhQj0QtYmcV...` |
| `VITE_SENTRY_DSN` | Sentry error tracking DSN | `https://xxx@sentry.io/xxx` |
| `VITE_PLAUSIBLE_DOMAIN` | Plausible analytics domain | `yourdomain.com` |
| `VITE_GA_MEASUREMENT_ID` | Google Analytics measurement ID | `G-XXXXXXXXXX` |

---

## 📋 Complete List by Category

### Payment System (Edge Functions):
```
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRICE_ID_PREMIUM_10
STRIPE_PRICE_ID_PREMIUM_100
```

### Supabase Core (Auto-injected):
```
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

### Client-Side (Required):
```
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

### Client-Side (Optional):
```
VITE_STRIPE_PUBLISHABLE_KEY
VITE_SENTRY_DSN
VITE_PLAUSIBLE_DOMAIN
VITE_GA_MEASUREMENT_ID
```

---

## 🚀 How to Set Edge Function Secrets

### Using Supabase CLI:
```bash
supabase secrets set STRIPE_SECRET_KEY=sk_live_...
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_10=price_...
supabase secrets set STRIPE_PRICE_ID_PREMIUM_100=price_...
```

### Using Supabase Dashboard:
1. Go to **Project Settings > Edge Functions > Secrets**
2. Click **Add new secret**
3. Enter the variable name and value
4. Click **Save**

---

## ✅ Validation Status

The code now validates these environment variables:

### Edge Functions validate:
- ✅ `STRIPE_SECRET_KEY` (required)
- ✅ `STRIPE_WEBHOOK_SECRET` (required for webhook function)
- ✅ `SUPABASE_URL` (required, but auto-injected)
- ✅ `SUPABASE_SERVICE_ROLE_KEY` (required, but auto-injected)

### Client validates:
- ✅ `VITE_SUPABASE_URL` (required)
- ✅ `VITE_SUPABASE_PUBLISHABLE_KEY` (required)
- ⚠️ `VITE_STRIPE_PUBLISHABLE_KEY` (optional - payment features disabled if missing)

---

## 🔍 Where Each Variable is Used

### `STRIPE_SECRET_KEY`
- Used in: All payment Edge Functions
- Purpose: Authenticate with Stripe API
- Security: **CRITICAL** - Never expose client-side

### `STRIPE_WEBHOOK_SECRET`
- Used in: `stripe-webhook` function only
- Purpose: Verify webhook requests are from Stripe
- Security: **CRITICAL** - Prevents webhook spoofing

### `STRIPE_PRICE_ID_PREMIUM_10`
- Used in: `create-checkout-session`, `stripe-webhook`
- Purpose: Map subscription tier to Stripe Price ID
- Format: `price_xxxxxxxxxxxxx`

### `STRIPE_PRICE_ID_PREMIUM_100`
- Used in: `create-checkout-session`, `stripe-webhook`
- Purpose: Map subscription tier to Stripe Price ID
- Format: `price_xxxxxxxxxxxxx`

### `VITE_SUPABASE_URL`
- Used in: All client-side Supabase calls
- Purpose: Connect to your Supabase project
- Format: `https://xxxxx.supabase.co`

### `VITE_SUPABASE_PUBLISHABLE_KEY`
- Used in: All client-side Supabase calls
- Purpose: Authenticate client requests
- Security: Safe to expose (public/anonymous key)

### `VITE_STRIPE_PUBLISHABLE_KEY`
- Used in: Payment page (if configured)
- Purpose: Initialize Stripe.js client-side
- Security: Safe to expose (publishable key)

---

## ⚠️ Important Notes

1. **Never commit secrets to git** - Use `.env.local` and add to `.gitignore`
2. **Edge Function secrets** are stored securely in Supabase and not accessible client-side
3. **Client-side variables** must be prefixed with `VITE_` to be accessible in the browser
4. **Auto-injected variables** (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) are available in Edge Functions automatically
5. **Webhook secret** is different from API keys - get it from the webhook endpoint configuration

---

## 🧪 Testing

To verify your environment variables are set correctly:

### Check Edge Function Secrets:
```bash
supabase secrets list
```

### Check Client Variables:
```bash
# In your .env file
cat .env | grep VITE_
```

---

## 📚 Related Documentation

- [Supabase Edge Functions Secrets](https://supabase.com/docs/guides/functions/secrets)
- [Stripe API Keys](https://stripe.com/docs/keys)
- [Stripe Webhooks](https://stripe.com/docs/webhooks)

