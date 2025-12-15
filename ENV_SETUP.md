# Environment Variables Setup Guide

## ✅ PayPal Client ID Configured

Your PayPal Client ID for **SANDBOX** environment:
```
AeDLuCnhyqyO7Hdy5tCOs8xITay3dGID_0qgIyfU650ZoOIYDKuGTyfPjOITRzpwcEoGeNMKHkrGlsz4
```

## 📝 Setup Instructions

### 1. Create `.env` File

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 2. Update `.env` File

Open `.env` and update with your actual values:

```bash
# Supabase Configuration (Required)
VITE_SUPABASE_URL=your_actual_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_actual_supabase_key

# PayPal Configuration (Live Environment)
VITE_PAYPAL_CLIENT_ID=AeDLuCnhyqyO7Hdy5tCOs8xITay3dGID_0qgIyfU650ZoOIYDKuGTyfPjOITRzpwcEoGeNMKHkrGlsz4
VITE_PAYPAL_ENVIRONMENT=live
VITE_PAYPAL_EMAIL=your-paypal-business@email.com
```

### 3. Set Supabase Secrets (Server-Side)

Go to **Supabase Dashboard** → **Project Settings** → **Edge Functions** → **Secrets**:

```bash
PAYPAL_CLIENT_SECRET=your_client_secret_from_paypal
PAYPAL_ENVIRONMENT=live
```

**⚠️ Important**: 
- Never commit `.env` file to git (it's in `.gitignore`)
- Client Secret must be in Supabase Secrets, NOT in `.env`
- Client Secret is server-side only

## 🔐 Still Need: PayPal Client Secret

To complete PayPal integration, get your **Client Secret**:

1. Go to https://developer.paypal.com/
2. Log in with your PayPal Business account
3. Navigate to **Dashboard** → **My Apps & Credentials**
4. Find your app (the one with the Client ID above)
5. Under **"REST API credentials"**, click **"Show"** next to **Secret**
6. Copy the **Client Secret**
7. Add it to **Supabase Secrets** (see step 3 above)

## 🚀 Deployment

### For Vercel/Netlify/etc:

Set these environment variables in your deployment platform:
- `VITE_PAYPAL_CLIENT_ID`
- `VITE_PAYPAL_ENVIRONMENT`
- `VITE_PAYPAL_EMAIL` (optional)
- All other `VITE_*` variables

### For Supabase Edge Functions:

Set secrets in Supabase Dashboard:
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_ENVIRONMENT`

## ✅ Verification

After setting up:
1. Restart your dev server (`npm run dev`)
2. Check browser console for PayPal SDK loading
3. Test payment flow (use test mode first if available)

## 📚 Related Files

- `.env.example` - Template for environment variables
- `PAYMENT_SETUP_INSTRUCTIONS.md` - Detailed payment setup
- `PAYMENT_SYSTEM_REVIEW.md` - Technical review

