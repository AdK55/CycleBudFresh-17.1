/**
 * Audit Logger for Payment Operations
 * Logs all payment-related actions for compliance and debugging
 */

import { supabase } from '@/integrations/supabase/client';

export type AuditAction = 
  | 'payment_created'
  | 'payment_completed'
  | 'payment_failed'
  | 'subscription_created'
  | 'subscription_updated'
  | 'subscription_cancelled'
  | 'subscription_changed'
  | 'refund_issued'
  | 'dispute_created'
  | 'webhook_received'
  | 'verification_attempted'
  | 'error_occurred';

export type AuditEntityType = 
  | 'checkout_session'
  | 'subscription'
  | 'payment'
  | 'invoice'
  | 'customer'
  | 'webhook';

export interface AuditLogDetails {
  [key: string]: any;
}

/**
 * Logs a payment-related action to the audit trail
 * This should be called from Edge Functions using service role
 */
export async function logPaymentAction(
  userId: string | null,
  action: AuditAction,
  entityType: AuditEntityType,
  entityId: string | null,
  details: AuditLogDetails = {},
  ipAddress?: string,
  userAgent?: string
): Promise<void> {
  try {
    // This should be called from Edge Functions, not client-side
    // Client-side calls will be logged via Edge Functions
    console.log('Audit log:', { userId, action, entityType, entityId, details });
    
    // In production, this would call an Edge Function that uses service role
    // For now, we'll just log to console in client-side
    if (typeof window !== 'undefined') {
      // Client-side: log to console and optionally send to analytics
      console.warn('Audit logging should be done server-side via Edge Functions');
    }
  } catch (error) {
    console.error('Failed to log audit action:', error);
    // Don't throw - audit logging failures shouldn't break the app
  }
}

/**
 * Gets audit logs for a user (client-side)
 */
export async function getUserAuditLogs(userId: string, limit: number = 50) {
  try {
    const { data, error } = await supabase
      .from('payment_audit_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Failed to fetch audit logs:', error);
    return [];
  }
}

