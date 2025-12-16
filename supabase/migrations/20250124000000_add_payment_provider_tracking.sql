-- Migration: Add payment provider tracking for compliance with Apple/Google policies
-- This allows tracking which payment method was used (Stripe, Apple IAP, Google Play Billing)

-- Add payment provider column to profiles table
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS payment_provider TEXT CHECK (payment_provider IN ('stripe', 'apple', 'google')) DEFAULT 'stripe';

-- Add Apple IAP tracking fields
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS apple_transaction_id TEXT,
  ADD COLUMN IF NOT EXISTS apple_original_transaction_id TEXT,
  ADD COLUMN IF NOT EXISTS apple_product_id TEXT;

-- Add Google Play Billing tracking fields
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS google_purchase_token TEXT,
  ADD COLUMN IF NOT EXISTS google_order_id TEXT,
  ADD COLUMN IF NOT EXISTS google_product_id TEXT;

-- Create indexes for payment provider queries
CREATE INDEX IF NOT EXISTS idx_profiles_payment_provider 
  ON public.profiles(payment_provider);

CREATE INDEX IF NOT EXISTS idx_profiles_apple_transaction_id 
  ON public.profiles(apple_transaction_id);

CREATE INDEX IF NOT EXISTS idx_profiles_google_purchase_token 
  ON public.profiles(google_purchase_token);

-- Update payment_transactions table to track payment provider
ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS payment_provider TEXT CHECK (payment_provider IN ('stripe', 'apple', 'google')) DEFAULT 'stripe',
  ADD COLUMN IF NOT EXISTS apple_transaction_id TEXT,
  ADD COLUMN IF NOT EXISTS google_purchase_token TEXT;

-- Create indexes for payment_transactions
CREATE INDEX IF NOT EXISTS idx_payment_transactions_payment_provider 
  ON public.payment_transactions(payment_provider);

-- Add comment explaining the payment provider field
COMMENT ON COLUMN public.profiles.payment_provider IS 'Payment provider used: stripe (web), apple (iOS IAP), google (Android Play Billing)';
COMMENT ON COLUMN public.profiles.apple_transaction_id IS 'Apple IAP transaction ID for receipt verification';
COMMENT ON COLUMN public.profiles.google_purchase_token IS 'Google Play purchase token for purchase verification';
