-- ============================================
-- COMPLETE DATABASE MIGRATION SCRIPT
-- Run this ENTIRE file in Supabase SQL Editor
-- ============================================
-- This combines all migrations in the correct order
-- Copy everything below and paste into Supabase Dashboard > SQL Editor > Run

-- ============================================
-- MIGRATION 1: Initial Schema (MUST RUN FIRST)
-- ============================================
-- Create profiles table for user data
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'premium_3', 'premium_20')),
  stripe_customer_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create tracked_persons table
CREATE TABLE IF NOT EXISTS public.tracked_persons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  last_period_date DATE NOT NULL,
  cycle_length INTEGER NOT NULL DEFAULT 28,
  period_length INTEGER NOT NULL DEFAULT 5,
  birth_year INTEGER,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on tracked_persons
ALTER TABLE public.tracked_persons ENABLE ROW LEVEL SECURITY;

-- Tracked persons policies
DROP POLICY IF EXISTS "Users can view own tracked persons" ON public.tracked_persons;
CREATE POLICY "Users can view own tracked persons" ON public.tracked_persons FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own tracked persons" ON public.tracked_persons;
CREATE POLICY "Users can insert own tracked persons" ON public.tracked_persons FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own tracked persons" ON public.tracked_persons;
CREATE POLICY "Users can update own tracked persons" ON public.tracked_persons FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own tracked persons" ON public.tracked_persons;
CREATE POLICY "Users can delete own tracked persons" ON public.tracked_persons FOR DELETE USING (auth.uid() = user_id);

-- Create daily_insights table with 28 days of content
CREATE TABLE IF NOT EXISTS public.daily_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cycle_day INTEGER NOT NULL CHECK (cycle_day >= 1 AND cycle_day <= 28),
  phase TEXT NOT NULL CHECK (phase IN ('menstrual', 'follicular', 'ovulation', 'luteal')),
  biology_title TEXT NOT NULL,
  biology_content TEXT NOT NULL,
  emotional_title TEXT NOT NULL,
  emotional_content TEXT NOT NULL,
  energy_title TEXT NOT NULL,
  energy_content TEXT NOT NULL,
  cravings_title TEXT NOT NULL,
  cravings_content TEXT NOT NULL,
  mission_title TEXT NOT NULL,
  mission_content TEXT NOT NULL,
  UNIQUE(cycle_day)
);

-- Daily insights is public read-only
ALTER TABLE public.daily_insights ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read daily insights" ON public.daily_insights;
CREATE POLICY "Anyone can read daily insights" ON public.daily_insights FOR SELECT USING (true);

-- Create phase_content table for educational content
CREATE TABLE IF NOT EXISTS public.phase_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phase TEXT NOT NULL UNIQUE CHECK (phase IN ('menstrual', 'follicular', 'ovulation', 'luteal')),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  description TEXT NOT NULL,
  duration_days TEXT NOT NULL,
  hormone_summary TEXT NOT NULL,
  physical_symptoms TEXT[] NOT NULL,
  emotional_patterns TEXT[] NOT NULL,
  do_this TEXT[] NOT NULL,
  avoid_this TEXT[] NOT NULL,
  color TEXT NOT NULL
);

-- Phase content is public read-only
ALTER TABLE public.phase_content ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read phase content" ON public.phase_content;
CREATE POLICY "Anyone can read phase content" ON public.phase_content FOR SELECT USING (true);

-- Create life_stages_content table
CREATE TABLE IF NOT EXISTS public.life_stages_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  stage TEXT NOT NULL UNIQUE CHECK (stage IN ('teens', 'twenties_thirties', 'forties_plus', 'menopause')),
  title TEXT NOT NULL,
  age_range TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  description TEXT NOT NULL,
  cycle_characteristics TEXT[] NOT NULL,
  common_experiences TEXT[] NOT NULL,
  support_tips TEXT[] NOT NULL
);

-- Life stages content is public read-only
ALTER TABLE public.life_stages_content ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read life stages content" ON public.life_stages_content;
CREATE POLICY "Anyone can read life stages content" ON public.life_stages_content FOR SELECT USING (true);

-- Create faq_content table
CREATE TABLE IF NOT EXISTS public.faq_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- FAQ content is public read-only
ALTER TABLE public.faq_content ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read faq content" ON public.faq_content;
CREATE POLICY "Anyone can read faq content" ON public.faq_content FOR SELECT USING (true);

-- Create function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for timestamp updates
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_tracked_persons_updated_at ON public.tracked_persons;
CREATE TRIGGER update_tracked_persons_updated_at
  BEFORE UPDATE ON public.tracked_persons
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- MIGRATION 2: Fix Subscription Tiers
-- ============================================
-- Drop the old constraint
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_subscription_tier_check;

-- Add new constraint with correct tier values
ALTER TABLE public.profiles
ADD CONSTRAINT profiles_subscription_tier_check 
CHECK (subscription_tier IN ('free', 'premium_10', 'premium_100'));

-- Update existing data to match new tier names
UPDATE public.profiles 
SET subscription_tier = 'premium_10' 
WHERE subscription_tier = 'premium_3';

UPDATE public.profiles 
SET subscription_tier = 'premium_100' 
WHERE subscription_tier = 'premium_20';

-- ============================================
-- MIGRATION 3: Create Notifications
-- ============================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tracked_person_id UUID NOT NULL REFERENCES public.tracked_persons(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('new_cycle', 'period_started', 'period_ending_soon')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications" ON public.notifications 
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own notifications" ON public.notifications;
CREATE POLICY "Users can insert own notifications" ON public.notifications 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications 
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can delete own notifications" ON public.notifications 
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

ALTER TABLE public.tracked_persons 
  ADD COLUMN IF NOT EXISTS last_cycle_notification_date DATE;

-- ============================================
-- MIGRATION 4: Create Payment System
-- ============================================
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

ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own payment intents" ON public.payment_intents;
CREATE POLICY "Users can view own payment intents" ON public.payment_intents
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own payment intents" ON public.payment_intents;
CREATE POLICY "Users can insert own payment intents" ON public.payment_intents
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can update payment intents" ON public.payment_intents;
CREATE POLICY "Service role can update payment intents" ON public.payment_intents
  FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Users can view own payment transactions" ON public.payment_transactions;
CREATE POLICY "Users can view own payment transactions" ON public.payment_transactions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can insert payment transactions" ON public.payment_transactions;
CREATE POLICY "Service role can insert payment transactions" ON public.payment_transactions
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can update payment transactions" ON public.payment_transactions;
CREATE POLICY "Service role can update payment transactions" ON public.payment_transactions
  FOR UPDATE USING (true);

CREATE INDEX IF NOT EXISTS idx_payment_intents_user_id ON public.payment_intents(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_status ON public.payment_intents(status);
CREATE INDEX IF NOT EXISTS idx_payment_intents_paypal_order_id ON public.payment_intents(paypal_order_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id ON public.payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_receipt_number ON public.payment_transactions(receipt_number);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_paypal_order_id ON public.payment_transactions(paypal_order_id);

CREATE OR REPLACE FUNCTION generate_receipt_number()
RETURNS TEXT AS $$
DECLARE
  receipt_num TEXT;
  exists_check BOOLEAN;
BEGIN
  LOOP
    receipt_num := 'REC-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || 
                   UPPER(SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 6));
    
    SELECT EXISTS(SELECT 1 FROM public.payment_transactions WHERE receipt_number = receipt_num) INTO exists_check;
    
    EXIT WHEN NOT exists_check;
  END LOOP;
  
  RETURN receipt_num;
END;
$$ LANGUAGE plpgsql;

-- Update profiles table constraint (if not already updated)
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_subscription_tier_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_subscription_tier_check 
  CHECK (subscription_tier IN ('free', 'premium_10', 'premium_100'));

-- ============================================
-- MIGRATION 5: Notification Improvements
-- ============================================
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS delivery_status TEXT DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'delivered', 'failed', 'retrying')),
  ADD COLUMN IF NOT EXISTS delivery_attempts INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_delivery_attempt TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS push_notification_sent BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE;

CREATE TABLE IF NOT EXISTS public.notification_retry_queue (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.notification_retry_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role can manage retry queue" ON public.notification_retry_queue;
CREATE POLICY "Service role can manage retry queue" ON public.notification_retry_queue
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Users can view own retry queue" ON public.notification_retry_queue;
CREATE POLICY "Users can view own retry queue" ON public.notification_retry_queue
  FOR SELECT USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_notification_retry_queue_scheduled_at ON public.notification_retry_queue(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_notification_retry_queue_notification_id ON public.notification_retry_queue(notification_id);

CREATE OR REPLACE FUNCTION cleanup_old_notifications()
RETURNS void AS $$
BEGIN
  DELETE FROM public.notifications
  WHERE created_at < NOW() - INTERVAL '30 days'
    AND read = true;
END;
$$ LANGUAGE plpgsql;

CREATE INDEX IF NOT EXISTS idx_notifications_created_at_read ON public.notifications(created_at, read);

-- ============================================
-- MIGRATION 6: User Analytics
-- ============================================
CREATE TABLE IF NOT EXISTS public.user_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ip_address INET,
  user_agent TEXT,
  device_type TEXT,
  browser TEXT,
  os TEXT,
  country TEXT,
  city TEXT,
  region TEXT,
  timezone TEXT,
  referrer TEXT,
  landing_page TEXT,
  session_duration INTEGER,
  page_views INTEGER DEFAULT 1,
  last_activity TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  metadata JSONB DEFAULT '{}'::jsonb
);

ALTER TABLE public.user_analytics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role can manage user analytics" ON public.user_analytics;
CREATE POLICY "Service role can manage user analytics" ON public.user_analytics
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Users can view own analytics" ON public.user_analytics;
CREATE POLICY "Users can view own analytics" ON public.user_analytics
  FOR SELECT USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_user_analytics_user_id ON public.user_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_user_analytics_last_activity ON public.user_analytics(last_activity);
CREATE INDEX IF NOT EXISTS idx_user_analytics_country ON public.user_analytics(country);
CREATE INDEX IF NOT EXISTS idx_user_analytics_device_type ON public.user_analytics(device_type);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS login_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_session_time INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_ip_address INET,
  ADD COLUMN IF NOT EXISTS last_country TEXT,
  ADD COLUMN IF NOT EXISTS last_device_type TEXT,
  ADD COLUMN IF NOT EXISTS analytics_metadata JSONB DEFAULT '{}'::jsonb;

-- ============================================
-- VERIFICATION QUERY
-- ============================================
-- Run this to verify all tables were created successfully
SELECT 
  'Migration Complete!' as status,
  COUNT(*) as tables_created
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'profiles',
  'tracked_persons',
  'notifications',
  'payment_intents',
  'payment_transactions',
  'notification_retry_queue',
  'user_analytics'
);

-- Should return: 7 tables created

