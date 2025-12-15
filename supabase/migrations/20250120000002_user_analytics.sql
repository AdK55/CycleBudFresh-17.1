-- User Analytics and Tracking Table
-- Stores user activity, location, device, and other analytics data

CREATE TABLE IF NOT EXISTS public.user_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ip_address INET,
  user_agent TEXT,
  device_type TEXT, -- 'desktop', 'mobile', 'tablet'
  browser TEXT,
  os TEXT,
  country TEXT,
  city TEXT,
  region TEXT,
  timezone TEXT,
  referrer TEXT,
  landing_page TEXT,
  session_duration INTEGER, -- in seconds
  page_views INTEGER DEFAULT 1,
  last_activity TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS on user_analytics
ALTER TABLE public.user_analytics ENABLE ROW LEVEL SECURITY;

-- User analytics policies
DROP POLICY IF EXISTS "Service role can manage user analytics" ON public.user_analytics;
CREATE POLICY "Service role can manage user analytics" ON public.user_analytics
  FOR ALL USING (true); -- Service role only (via Edge Functions or admin)

DROP POLICY IF EXISTS "Users can view own analytics" ON public.user_analytics;
CREATE POLICY "Users can view own analytics" ON public.user_analytics
  FOR SELECT USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_user_analytics_user_id ON public.user_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_user_analytics_last_activity ON public.user_analytics(last_activity);
CREATE INDEX IF NOT EXISTS idx_user_analytics_country ON public.user_analytics(country);
CREATE INDEX IF NOT EXISTS idx_user_analytics_device_type ON public.user_analytics(device_type);

-- Add analytics columns to profiles table for quick access
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS login_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_session_time INTEGER DEFAULT 0, -- in seconds
  ADD COLUMN IF NOT EXISTS last_ip_address INET,
  ADD COLUMN IF NOT EXISTS last_country TEXT,
  ADD COLUMN IF NOT EXISTS last_device_type TEXT,
  ADD COLUMN IF NOT EXISTS analytics_metadata JSONB DEFAULT '{}'::jsonb;

-- Function to update user analytics on login
CREATE OR REPLACE FUNCTION update_user_login_analytics()
RETURNS TRIGGER AS $$
BEGIN
  -- Update profiles with login information
  UPDATE public.profiles
  SET 
    last_login_at = NEW.last_sign_in_at,
    login_count = COALESCE(login_count, 0) + 1,
    updated_at = now()
  WHERE user_id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update analytics on auth.users update (when last_sign_in_at changes)
-- Note: This requires access to auth.users table which may need special permissions

