import { TrackedPerson } from '@/types/database';
import { calculateCycleInfo, formatDate } from './cycle-utils';
import { differenceInDays } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { sendPushNotification } from '@/hooks/usePushNotifications';

const PERSON_NOTIFICATIONS_KEY = 'person_notifications';

/**
 * Checks if notifications are enabled for a specific person
 * @param personId - The ID of the tracked person
 * @returns true if notifications are enabled for this person, false otherwise
 */
function arePersonNotificationsEnabled(personId: string): boolean {
  const savedPreferences = localStorage.getItem(PERSON_NOTIFICATIONS_KEY);
  if (!savedPreferences) {
    return true; // Default to enabled if no preference is set
  }
  
  try {
    const prefs = JSON.parse(savedPreferences);
    return prefs[personId] !== false; // Default to enabled if not explicitly disabled
  } catch (e) {
    return true; // Default to enabled on error
  }
}

/**
 * Checks if a person has entered a new cycle and creates a notification if needed
 * @param person - The tracked person to check
 * @returns Promise that resolves when check is complete
 */
export async function checkForNewCycle(person: TrackedPerson): Promise<void> {
  // Check if notifications are enabled for this specific person
  if (!arePersonNotificationsEnabled(person.id)) {
    console.log(`Notifications disabled for person ${person.id}`);
    return;
  }

  if (!person.last_period_date) {
    console.log(`No last_period_date for person ${person.id}`);
    return;
  }

  const cycleInfo = calculateCycleInfo(person.last_period_date, person.cycle_length, person.period_length);
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Normalize to start of day
  const lastPeriodDate = new Date(person.last_period_date);
  lastPeriodDate.setHours(0, 0, 0, 0); // Normalize to start of day
  
  // Calculate days since last period
  const daysSinceLastPeriod = differenceInDays(today, lastPeriodDate);
  
  // Check if person is on day 1 of their cycle (new cycle started)
  // Day 1 means the last period date is today (or very recent)
  const isNewCycle = cycleInfo.currentDay === 1 || daysSinceLastPeriod === 0;
  
  console.log(`Checking cycle for ${person.name}:`, {
    lastPeriodDate: person.last_period_date,
    currentDay: cycleInfo.currentDay,
    daysSinceLastPeriod,
    isNewCycle,
    lastNotificationDate: person.last_cycle_notification_date,
  });
  
  // Get the last notification date for this person
  const lastNotificationDate = person.last_cycle_notification_date 
    ? new Date(person.last_cycle_notification_date)
    : null;

  // Only create notification if:
  // 1. It's day 1 of the cycle (new cycle started - last period is today or yesterday)
  // 2. We haven't notified about this cycle yet (last notification was before today or doesn't exist)
  if (isNewCycle) {
    const todayStr = today.toISOString().split('T')[0];
    const lastNotifDateStr = lastNotificationDate ? lastNotificationDate.toISOString().split('T')[0] : null;
    
    // Notify if we haven't notified today yet
    const shouldNotify = !lastNotifDateStr || lastNotifDateStr !== todayStr;

    console.log(`Should notify:`, {
      shouldNotify,
      todayStr,
      lastNotifDateStr,
    });

    if (shouldNotify) {
      // Check if we should batch this notification
      const notificationBatching = await import('./notification-batching');
      
      const batchResult = notificationBatching.shouldBatchNotification(person.user_id, person.id, person.name);
      
      if (batchResult.batch && !batchResult.shouldSend) {
        // Notification batched, will be sent later
        console.log(`Notification for ${person.name} batched`);
        return;
      }
      
      // Send batched notification if batch is ready
      if (batchResult.batch && batchResult.shouldSend) {
        const batch = notificationBatching.getBatchedNotification(person.user_id);
        if (batch) {
          await notificationBatching.createBatchedNotification(person.user_id, batch);
          return;
        }
      }
      
      // Send individual notification
      const notificationTitle = `${person.name} started a new cycle`;
      const notificationMessage = `${person.name} has started a new cycle today. This is day 1 of their ${person.cycle_length}-day cycle.`;

      console.log(`Creating notification for ${person.name}`);

      // Create notification in database with retry mechanism
      const { retryNotificationCreation } = await import('./notification-retry');
      
      const notificationData = {
        user_id: person.user_id,
        tracked_person_id: person.id,
        type: 'new_cycle',
        title: notificationTitle,
        message: notificationMessage,
      };

      const result = await retryNotificationCreation(notificationData);

      if (!result.success) {
        console.error('Failed to create notification after retries:', result.error);
        return;
      }

      console.log('Notification created:', result.notificationId);

      // Update last_cycle_notification_date to prevent duplicate notifications
      const updateResult = await supabase
        .from('tracked_persons')
        .update({ 
          last_cycle_notification_date: todayStr
        })
        .eq('id', person.id);

      if (updateResult.error) {
        console.error('Error updating last_cycle_notification_date:', updateResult.error);
      } else {
        console.log('Updated last_cycle_notification_date for', person.name);
      }

      // Trigger a custom event to notify the UI to refetch notifications
      window.dispatchEvent(new CustomEvent('notification-created', {
        detail: { personId: person.id, notificationId: notificationData.id }
      }));
    } else {
      console.log(`Already notified today for ${person.name}`);
    }
  } else {
    console.log(`${person.name} is not on day 1 (current day: ${cycleInfo.currentDay})`);
  }
}

/**
 * Checks all tracked persons for new cycles and creates notifications
 * @param persons - Array of tracked persons to check
 */
export async function checkAllPersonsForNewCycles(persons: TrackedPerson[]): Promise<void> {
  await Promise.all(persons.map(person => checkForNewCycle(person)));
}

