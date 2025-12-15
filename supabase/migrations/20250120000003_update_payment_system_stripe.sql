-- Migration: Update payment system for Stripe
-- This migration updates the payment tables to use Stripe instead of PayPal

-- Update payment_intents table: Remove PayPal-specific columns, add Stripe columns
ALTER TABLE public.payment_intents
  DROP COLUMN IF EXISTS paypal_order_id,
  DROP COLUMN IF EXISTS paypal_payer_id,
  ADD COLUMN IF NOT EXISTS stripe_checkout_session_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;

-- Update payment_transactions table: Remove PayPal-specific columns, add Stripe columns
ALTER TABLE public.payment_transactions
  DROP COLUMN IF EXISTS paypal_order_id,
  DROP COLUMN IF EXISTS paypal_payer_id,
  DROP COLUMN IF EXISTS paypal_transaction_id,
  ADD COLUMN IF NOT EXISTS stripe_checkout_session_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;

-- Update indexes: Remove PayPal indexes, add Stripe indexes
DROP INDEX IF EXISTS idx_payment_intents_paypal_order_id;
DROP INDEX IF EXISTS idx_payment_transactions_paypal_order_id;

CREATE INDEX IF NOT EXISTS idx_payment_intents_stripe_checkout_session_id 
  ON public.payment_intents(stripe_checkout_session_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_stripe_checkout_session_id 
  ON public.payment_transactions(stripe_checkout_session_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_stripe_subscription_id 
  ON public.payment_transactions(stripe_subscription_id);

-- Update payment_intents status to include 'processing' for Stripe
ALTER TABLE public.payment_intents
  DROP CONSTRAINT IF EXISTS payment_intents_status_check;

ALTER TABLE public.payment_intents
  ADD CONSTRAINT payment_intents_status_check 
  CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'expired', 'canceled'));

-- Note: Existing payment_transactions with PayPal data will remain in the database
-- but new transactions will use Stripe fields

