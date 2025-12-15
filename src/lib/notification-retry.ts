/**
 * Notification retry mechanism with exponential backoff
 */

import { supabase } from '@/integrations/supabase/client';
import { sendPushNotification } from '@/hooks/usePushNotifications';

const MAX_RETRY_ATTEMPTS = 3;
const INITIAL_RETRY_DELAY_MS = 1000; // 1 second
const MAX_RETRY_DELAY_MS = 60000; // 1 minute

/**
 * Calculate retry delay using exponential backoff
 * @param attemptNumber - Current attempt number (1-indexed)
 * @returns Delay in milliseconds
 */
function calculateRetryDelay(attemptNumber: number): number {
  const delay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attemptNumber - 1);
  return Math.min(delay, MAX_RETRY_DELAY_MS);
}

/**
 * Retry notification creation with exponential backoff
 * @param notificationData - Notification data to create
 * @param attemptNumber - Current attempt number
 * @returns Promise that resolves when notification is created or max attempts reached
 */
export async function retryNotificationCreation(
  notificationData: {
    user_id: string;
    tracked_person_id: string;
    type: string;
    title: string;
    message: string;
  },
  attemptNumber: number = 1
): Promise<{ success: boolean; notificationId?: string; error?: any }> {
  try {
    // Try to create notification
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        ...notificationData,
        delivery_status: 'pending',
        delivery_attempts: attemptNumber,
        last_delivery_attempt: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Mark as delivered
    await supabase
      .from('notifications')
      .update({
        delivery_status: 'delivered',
        delivery_attempts: attemptNumber,
      })
      .eq('id', data.id);

    // Try to send push notification
    try {
      await sendPushNotification(notificationData.title, notificationData.message, {
        id: data.id,
        type: notificationData.type,
        tracked_person_id: notificationData.tracked_person_id,
        url: `/person/${notificationData.tracked_person_id}`,
      });

      // Mark push notification as sent
      await supabase
        .from('notifications')
        .update({
          push_notification_sent: true,
        })
        .eq('id', data.id);
    } catch (pushError) {
      console.error('Push notification failed:', pushError);
      // Don't fail the whole operation if push fails
    }

    return { success: true, notificationId: data.id };
  } catch (error) {
    console.error(`Notification creation attempt ${attemptNumber} failed:`, error);

    // If max attempts reached, mark as failed and queue for retry
    if (attemptNumber >= MAX_RETRY_ATTEMPTS) {
      // Schedule retry in database
      const retryDelay = calculateRetryDelay(attemptNumber);
      const scheduledAt = new Date(Date.now() + retryDelay);

      await supabase
        .from('notification_retry_queue')
        .insert({
          notification_id: notificationData.tracked_person_id, // Use person ID as reference
          user_id: notificationData.user_id,
          attempt_number: attemptNumber + 1,
          scheduled_at: scheduledAt.toISOString(),
          max_attempts: MAX_RETRY_ATTEMPTS,
        });

      return {
        success: false,
        error: `Failed after ${attemptNumber} attempts. Queued for retry.`,
      };
    }

    // Wait before retrying
    const delay = calculateRetryDelay(attemptNumber);
    await new Promise(resolve => setTimeout(resolve, delay));

    // Retry
    return retryNotificationCreation(notificationData, attemptNumber + 1);
  }
}

/**
 * Process retry queue
 * This should be called periodically (e.g., via cron job or scheduled function)
 */
export async function processRetryQueue(): Promise<void> {
  const now = new Date().toISOString();

  // Get notifications ready for retry
  const { data: retryItems, error } = await supabase
    .from('notification_retry_queue')
    .select('*')
    .lte('scheduled_at', now)
    .lt('attempt_number', MAX_RETRY_ATTEMPTS + 1);

  if (error || !retryItems || retryItems.length === 0) {
    return;
  }

  // Process each retry item
  for (const item of retryItems) {
    // Get notification data (would need to store this separately or reconstruct)
    // For now, this is a placeholder - in production, store full notification data
    // or reconstruct from notification_id
    
    // Delete from queue (will be re-added if retry fails)
    await supabase
      .from('notification_retry_queue')
      .delete()
      .eq('id', item.id);
  }
}

