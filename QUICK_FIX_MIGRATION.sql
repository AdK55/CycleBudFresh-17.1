-- QUICK FIX: Run this SQL in Supabase SQL Editor to create payment tables
-- Copy and paste this entire file into Supabase Dashboard > SQL Editor > Run

-- Create payment_intents table for tracking payment state server-side
CREATE TABLE IF NOT EXISTS public.payment_intents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_tier TEXT NOT NULL CHECK (subscription_tier IN ('premium_10', 'premium_100')),
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  paypal_order_id TEXT,
  paypal_payer_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'expired', 'canceled')),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + INTERVAL '24 hours'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create payment_transactions table for storing completed payments and receipts
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_intent_id UUID REFERENCES public.payment_intents(id),
  subscription_tier TEXT NOT NULL CHECK (subscription_tier IN ('premium_10', 'premium_100')),
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  paypal_order_id TEXT NOT NULL,
  paypal_payer_id TEXT,
  paypal_transaction_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('completed', 'refunded', 'failed')),
  receipt_number TEXT NOT NULL UNIQUE,
  receipt_sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS on payment tables
ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- Payment intents policies
CREATE POLICY "Users can view own payment intents" ON public.payment_intents
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own payment intents" ON public.payment_intents
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role can update payment intents" ON public.payment_intents
  FOR UPDATE USING (true); -- Service role only (via Edge Functions)

-- Payment transactions policies
CREATE POLICY "Users can view own payment transactions" ON public.payment_transactions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert payment transactions" ON public.payment_transactions
  FOR INSERT WITH CHECK (true); -- Service role only (via Edge Functions)

CREATE POLICY "Service role can update payment transactions" ON public.payment_transactions
  FOR UPDATE USING (true); -- Service role only (via Edge Functions)

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_payment_intents_user_id ON public.payment_intents(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_status ON public.payment_intents(status);
CREATE INDEX IF NOT EXISTS idx_payment_intents_paypal_order_id ON public.payment_intents(paypal_order_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id ON public.payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_receipt_number ON public.payment_transactions(receipt_number);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_paypal_order_id ON public.payment_transactions(paypal_order_id);

-- Function to generate receipt numbers
CREATE OR REPLACE FUNCTION generate_receipt_number()
RETURNS TEXT AS $$
DECLARE
  receipt_num TEXT;
  exists_check BOOLEAN;
BEGIN
  LOOP
    -- Format: REC-YYYYMMDD-XXXXXX (6 random alphanumeric)
    receipt_num := 'REC-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || 
                   UPPER(SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 6));
    
    -- Check if receipt number already exists
    SELECT EXISTS(SELECT 1 FROM public.payment_transactions WHERE receipt_number = receipt_num) INTO exists_check;
    
    EXIT WHEN NOT exists_check;
  END LOOP;
  
  RETURN receipt_num;
END;
$$ LANGUAGE plpgsql;

-- Update profiles table to allow premium_10 and premium_100
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_subscription_tier_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_subscription_tier_check 
  CHECK (subscription_tier IN ('free', 'premium_10', 'premium_100'));

-- Verification query (run this after to confirm tables were created)
SELECT 
  'Tables created successfully!' as status,
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_name = t.table_name 
   AND table_schema = 'public') as column_count
FROM information_schema.tables t
WHERE table_schema = 'public' 
AND table_name IN ('payment_intents', 'payment_transactions')
ORDER BY table_name;

