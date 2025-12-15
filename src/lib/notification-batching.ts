/**
 * Notification batching utility
 * Batches multiple notifications within a time window to avoid spam
 */

import { supabase } from '@/integrations/supabase/client';

const BATCH_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_BATCH_SIZE = 5;

interface BatchedNotification {
  personIds: string[];
  personNames: string[];
  count: number;
  timestamp: number;
}

// In-memory batch store (for single-instance deployments)
// For production, use Redis or Supabase database
const batchStore = new Map<string, BatchedNotification>();

/**
 * Batch notifications for a user
 * @param userId - User ID
 * @param personId - Person ID
 * @param personName - Person name
 * @returns Whether notification should be sent immediately or batched
 */
export function shouldBatchNotification(
  userId: string,
  personId: string,
  personName: string
): { batch: boolean; shouldSend: boolean } {
  const key = userId;
  const now = Date.now();
  
  const existing = batchStore.get(key);
  
  if (!existing || now - existing.timestamp > BATCH_WINDOW_MS) {
    // Start new batch
    batchStore.set(key, {
      personIds: [personId],
      personNames: [personName],
      count: 1,
      timestamp: now,
    });
    
    return { batch: false, shouldSend: false };
  }
  
  // Add to existing batch
  if (!existing.personIds.includes(personId)) {
    existing.personIds.push(personId);
    existing.personNames.push(personName);
    existing.count++;
  }
  
  batchStore.set(key, existing);
  
  // Send if batch is full or window expired
  if (existing.count >= MAX_BATCH_SIZE) {
    batchStore.delete(key);
    return { batch: true, shouldSend: true };
  }
  
  return { batch: true, shouldSend: false };
}

/**
 * Create batched notification message
 * @param userId - User ID
 * @returns Batched notification data or null if no batch
 */
export function getBatchedNotification(userId: string): BatchedNotification | null {
  return batchStore.get(userId) || null;
}

/**
 * Clear batch for user
 * @param userId - User ID
 */
export function clearBatch(userId: string): void {
  batchStore.delete(userId);
}

/**
 * Create batched notification in database
 * @param userId - User ID
 * @param batch - Batch data
 */
export async function createBatchedNotification(
  userId: string,
  batch: BatchedNotification
): Promise<void> {
  if (batch.count === 0) return;
  
  const namesList = batch.personNames.slice(0, 3);
  const remaining = batch.count - namesList.length;
  
  let title: string;
  let message: string;
  
  if (batch.count === 1) {
    title = `${batch.personNames[0]} started a new cycle`;
    message = `${batch.personNames[0]} has started a new cycle today.`;
  } else if (batch.count <= 3) {
    title = `${batch.count} people started new cycles`;
    message = `${namesList.join(', ')} ${batch.count === 2 ? 'have' : 'have'} started new cycles today.`;
  } else {
    title = `${batch.count} people started new cycles`;
    message = `${namesList.join(', ')} and ${remaining} other${remaining > 1 ? 's' : ''} started new cycles today.`;
  }
  
  await supabase
    .from('notifications')
    .insert({
      user_id: userId,
      tracked_person_id: batch.personIds[0], // Use first person ID
      type: 'new_cycle',
      title,
      message,
      metadata: {
        batched: true,
        person_count: batch.count,
        person_ids: batch.personIds,
      },
    });
  
  clearBatch(userId);
}

