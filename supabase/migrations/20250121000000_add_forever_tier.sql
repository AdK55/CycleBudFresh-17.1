-- Add 'forever' tier to subscription_tier constraint
-- This allows the Forever plan (one-time payment) to be stored in the database

-- Drop the existing constraint
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_subscription_tier_check;

-- Add new constraint with 'forever' tier included
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_subscription_tier_check 
  CHECK (subscription_tier IN ('free', 'premium_10', 'premium_100', 'forever'));

