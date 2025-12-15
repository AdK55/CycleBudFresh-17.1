-- Fix subscription tier constraint to match application code
-- This allows premium_10 (Standard) and premium_100 (Plus) tiers

-- Drop the old constraint
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_subscription_tier_check;

-- Add new constraint with correct tier values
ALTER TABLE public.profiles
ADD CONSTRAINT profiles_subscription_tier_check 
CHECK (subscription_tier IN ('free', 'premium_10', 'premium_100'));

-- Update existing data to match new tier names
-- Map old tier names to new ones
UPDATE public.profiles 
SET subscription_tier = 'premium_10' 
WHERE subscription_tier = 'premium_3';

UPDATE public.profiles 
SET subscription_tier = 'premium_100' 
WHERE subscription_tier = 'premium_20';

-- Verify the update
-- SELECT DISTINCT subscription_tier FROM public.profiles;

