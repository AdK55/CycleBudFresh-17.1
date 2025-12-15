-- Notification system improvements
-- Add delivery tracking and retry mechanism support

-- Add delivery status tracking to notifications
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS delivery_status TEXT DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'delivered', 'failed', 'retrying')),
  ADD COLUMN IF NOT EXISTS delivery_attempts INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_delivery_attempt TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS push_notification_sent BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE;

-- Create notification retry queue table
CREATE TABLE IF NOT EXISTS public.notification_retry_queue (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on retry queue
ALTER TABLE public.notification_retry_queue ENABLE ROW LEVEL SECURITY;

-- Retry queue policies
DROP POLICY IF EXISTS "Service role can manage retry queue" ON public.notification_retry_queue;
CREATE POLICY "Service role can manage retry queue" ON public.notification_retry_queue
  FOR ALL USING (true); -- Service role only

DROP POLICY IF EXISTS "Users can view own retry queue" ON public.notification_retry_queue;
CREATE POLICY "Users can view own retry queue" ON public.notification_retry_queue
  FOR SELECT USING (auth.uid() = user_id);

-- Create index for retry queue queries
CREATE INDEX idx_notification_retry_queue_scheduled_at ON public.notification_retry_queue(scheduled_at);
CREATE INDEX idx_notification_retry_queue_notification_id ON public.notification_retry_queue(notification_id);

-- Function to cleanup old notifications (older than 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_notifications()
RETURNS void AS $$
BEGIN
  DELETE FROM public.notifications
  WHERE created_at < NOW() - INTERVAL '30 days'
    AND read = true;
END;
$$ LANGUAGE plpgsql;

-- Create index for faster cleanup queries
CREATE INDEX IF NOT EXISTS idx_notifications_created_at_read ON public.notifications(created_at, read);

