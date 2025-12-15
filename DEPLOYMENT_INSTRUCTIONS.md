# Payment System Deployment Instructions

## Critical Payment Fixes - Deployment Guide

This guide walks you through deploying the critical payment security fixes that have been implemented.

## Prerequisites

1. Supabase CLI installed and logged in
2. PayPal Business Account with API access
3. PayPal Client ID and Client Secret
4. Access to Supabase project dashboard

## Step 1: Database Migration

Run the migration to create payment tables:

```bash
# Option 1: Using Supabase CLI
supabase migration up

# Option 2: Using Supabase Dashboard
# Copy and run the SQL from: supabase/migrations/20250120000000_create_payment_system.sql
```

**Verify Migration:**
- Check that `payment_intents` table exists
- Check that `payment_transactions` table exists
- Verify `profiles` table allows `premium_10` and `premium_100` tiers

## Step 2: Set Environment Secrets

Set the following secrets in your Supabase project:

```bash
# Required PayPal Credentials
supabase secrets set PAYPAL_CLIENT_ID=your_paypal_client_id
supabase secrets set PAYPAL_CLIENT_SECRET=your_paypal_client_secret
supabase secrets set PAYPAL_ENVIRONMENT=live  # or 'sandbox' for testing

# Optional: PayPal Webhook ID (set after configuring webhook)
supabase secrets set PAYPAL_WEBHOOK_ID=your_webhook_id
```

**Where to find these:**
- PayPal Client ID & Secret: [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/) → Your App → Credentials
- PayPal Environment: Use `live` for production, `sandbox` for testing

## Step 3: Deploy Edge Functions

Deploy the payment verification and webhook functions:

```bash
# Deploy payment verification function
supabase functions deploy verify-paypal-payment

# Deploy webhook handler
supabase functions deploy paypal-webhook

# Deploy receipt sender (optional)
supabase functions deploy send-receipt
```

**Verify Deployment:**
- Check Supabase Dashboard → Edge Functions
- All three functions should be listed and active

## Step 4: Configure PayPal Webhook

1. Go to [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/)
2. Select your app
3. Navigate to "Webhooks" section
4. Click "Add Webhook"
5. Enter webhook URL:
   ```
   https://your-project-ref.supabase.co/functions/v1/paypal-webhook
   ```
   Replace `your-project-ref` with your actual Supabase project reference
6. Select events to listen to:
   - `PAYMENT.CAPTURE.COMPLETED`
   - `PAYMENT.ORDER.COMPLETED`
   - `PAYMENT.CAPTURE.DENIED`
   - `PAYMENT.CAPTURE.REFUNDED`
7. Copy the Webhook ID and set it as a secret:
   ```bash
   supabase secrets set PAYPAL_WEBHOOK_ID=your_webhook_id
   ```

## Step 5: Update Client Environment Variables

Ensure your client-side environment variables are set:

```bash
# .env file
VITE_PAYPAL_CLIENT_ID=your_paypal_client_id
VITE_PAYPAL_ENVIRONMENT=live  # or 'sandbox'
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
```

## Step 6: Test Payment Flow

### Test Checklist

1. **Payment Intent Creation**
   - [ ] Click "Upgrade" on dashboard
   - [ ] Verify payment intent created in database
   - [ ] Check payment intent expires in 24 hours

2. **Payment Processing**
   - [ ] Complete PayPal payment
   - [ ] Verify payment intent updated with order ID
   - [ ] Check server-side verification called

3. **Subscription Update**
   - [ ] Verify subscription tier updated in database
   - [ ] Check payment transaction created
   - [ ] Verify receipt number generated

4. **Webhook Processing**
   - [ ] Send test webhook from PayPal Dashboard
   - [ ] Verify webhook processed successfully
   - [ ] Check subscription updated automatically

## Troubleshooting

### Payment Verification Fails

**Check:**
1. PayPal secrets are set correctly
2. PayPal Client Secret is valid
3. PayPal environment matches (live vs sandbox)
4. Edge Function logs in Supabase Dashboard

### Webhook Not Working

**Check:**
1. Webhook URL is correct and accessible
2. Webhook ID is set as secret
3. Events are selected in PayPal Dashboard
4. Webhook signature verification (may need full implementation)

### Payment Intent Not Found

**Check:**
1. Database migration ran successfully
2. Payment intent created before payment
3. Payment intent hasn't expired (24 hours)
4. User ID matches payment intent

## Security Checklist

Before going to production:

- [ ] All PayPal secrets set in Supabase
- [ ] Webhook configured and tested
- [ ] Database migration applied
- [ ] Edge Functions deployed
- [ ] Payment flow tested end-to-end
- [ ] Error handling verified
- [ ] Receipt generation working

## Post-Deployment Monitoring

Monitor these metrics:

1. **Payment Success Rate**
   - Track successful vs failed payments
   - Monitor payment intent completion rate

2. **Webhook Processing**
   - Check webhook delivery success rate
   - Monitor webhook processing errors

3. **Payment Verification**
   - Track verification success/failure
   - Monitor Edge Function errors

4. **Receipt Generation**
   - Verify receipts are generated
   - Check receipt delivery (if email integrated)

## Support

If you encounter issues:

1. Check Edge Function logs in Supabase Dashboard
2. Verify PayPal webhook configuration
3. Ensure all secrets are set correctly
4. Review payment intent status in database

## Next Steps

After deployment:

1. Integrate email service for receipt delivery
2. Add payment analytics dashboard
3. Implement rate limiting (recommended)
4. Add payment history UI for users

