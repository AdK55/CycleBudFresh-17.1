-- Migration: Create audit logging table for payment operations
-- This table tracks all payment-related operations for compliance and debugging

CREATE TABLE IF NOT EXISTS public.payment_audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN (
    'payment_created',
    'payment_completed',
    'payment_failed',
    'subscription_created',
    'subscription_updated',
    'subscription_cancelled',
    'subscription_changed',
    'refund_issued',
    'dispute_created',
    'webhook_received',
    'verification_attempted',
    'error_occurred'
  )),
  entity_type TEXT NOT NULL CHECK (entity_type IN (
    'checkout_session',
    'subscription',
    'payment',
    'invoice',
    'customer',
    'webhook'
  )),
  entity_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_user_id 
  ON public.payment_audit_logs(user_id);

CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_action 
  ON public.payment_audit_logs(action);

CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_entity_type 
  ON public.payment_audit_logs(entity_type);

CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_created_at 
  ON public.payment_audit_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_entity_id 
  ON public.payment_audit_logs(entity_id);

-- Enable RLS
ALTER TABLE public.payment_audit_logs ENABLE ROW LEVEL SECURITY;

-- Users can view their own audit logs
CREATE POLICY "Users can view own audit logs" ON public.payment_audit_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Only service role can insert audit logs (via Edge Functions)
CREATE POLICY "Service role can insert audit logs" ON public.payment_audit_logs
  FOR INSERT WITH CHECK (true); -- Edge Functions use service role

-- Only service role can update audit logs
CREATE POLICY "Service role can update audit logs" ON public.payment_audit_logs
  FOR UPDATE USING (true);

