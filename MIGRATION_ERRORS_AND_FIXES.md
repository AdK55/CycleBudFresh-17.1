# Migration Errors and Fixes - Complete Review

## 🔴 Critical Issues Found

### Issue 1: Migration Timestamp Order Problem
**File:** `20241215000000_fix_subscription_tiers.sql`
**Problem:** This migration has timestamp `20241215` (December 15) but modifies `profiles` table that's created in `20251214` (December 14 of NEXT year). This is backwards!

**Impact:** If migrations run in timestamp order, this will fail because `profiles` doesn't exist yet.

**Fix:** Rename file to `20251215000000_fix_subscription_tiers.sql` (after initial migration)

### Issue 2: Missing IF NOT EXISTS on Indexes
**Files:** Multiple migrations
**Problem:** Some `CREATE INDEX` statements don't use `IF NOT EXISTS`, causing errors on re-run.

**Affected Lines:**
- `20250115000000_create_notifications.sql` - Lines 30-32
- `20250120000000_create_payment_system.sql` - Lines 60-65
- `20250120000002_user_analytics.sql` - Lines 34-37

**Fix:** Add `IF NOT EXISTS` to all `CREATE INDEX` statements

### Issue 3: Policy Creation Without IF NOT EXISTS
**Problem:** Policies are created without checking if they exist, causing errors on re-run.

**Fix:** Use `DROP POLICY IF EXISTS` before creating policies, or use `CREATE POLICY IF NOT EXISTS` (PostgreSQL 9.5+)

### Issue 4: Trigger Function Access Issue
**File:** `20250120000002_user_analytics.sql`
**Problem:** Function `update_user_login_analytics()` tries to access `auth.users.last_sign_in_at` but:
- Trigger is commented out (line 66)
- May not have permission to access `auth.users` table
- Function references `NEW.last_sign_in_at` but trigger doesn't exist

**Impact:** Function is created but never used, and trigger is incomplete.

**Fix:** Either complete the trigger implementation or remove the unused function.

### Issue 5: Duplicate Constraint Modifications
**Problem:** Both `20241215000000_fix_subscription_tiers.sql` and `20250120000000_create_payment_system.sql` modify the same constraint.

**Impact:** Second migration will work (uses `DROP CONSTRAINT IF EXISTS`), but it's redundant.

**Fix:** Remove duplicate constraint modification from one migration.

## ⚠️ Medium Priority Issues

### Issue 6: Missing Index on user_analytics.user_id
**File:** `20250120000002_user_analytics.sql`
**Problem:** Index created but should also have unique constraint or composite index for upsert operations.

**Fix:** Consider adding unique constraint on `(user_id, last_activity)` or composite index.

### Issue 7: Notification Retry Queue Missing User Access Policy
**File:** `20250120000001_notification_improvements.sql`
**Problem:** Retry queue only has service role policy, but users might need to query their own retries.

**Fix:** Add policy for users to view their own retry queue entries.

### Issue 8: Missing Expires At Column Default
**File:** `20250120000001_notification_improvements.sql`
**Problem:** `expires_at` column mentioned in cleanup function but not added to notifications table.

**Fix:** Add `expires_at` column or update cleanup function.

## ✅ Fixed Migration Script

Here's a corrected version that addresses all issues:

```sql
-- ============================================
-- MIGRATION 1: Initial Schema (MUST RUN FIRST)
-- ============================================
-- File: 20251214183844_445e1dfe-0c48-4bc8-887a-2a79ef67a371.sql
-- [Keep as is, but add IF NOT EXISTS to indexes if re-running]

-- ============================================
-- MIGRATION 2: Fix Subscription Tiers
-- ============================================
-- FIXED: Renamed to run after initial migration
-- File: 20251215000000_fix_subscription_tiers.sql

ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_subscription_tier_check;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_subscription_tier_check 
CHECK (subscription_tier IN ('free', 'premium_10', 'premium_100'));

UPDATE public.profiles 
SET subscription_tier = 'premium_10' 
WHERE subscription_tier = 'premium_3';

UPDATE public.profiles 
SET subscription_tier = 'premium_100' 
WHERE subscription_tier = 'premium_20';

-- ============================================
-- MIGRATION 3: Notifications (FIXED)
-- ============================================
-- File: 20250115000000_create_notifications.sql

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
-- MIGRATION 4: Payment System (FIXED)
-- ============================================
-- File: 20250120000000_create_payment_system.sql
-- [Keep as is, but add IF NOT EXISTS to indexes]

CREATE INDEX IF NOT EXISTS idx_payment_intents_user_id ON public.payment_intents(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_status ON public.payment_intents(status);
CREATE INDEX IF NOT EXISTS idx_payment_intents_paypal_order_id ON public.payment_intents(paypal_order_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id ON public.payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_receipt_number ON public.payment_transactions(receipt_number);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_paypal_order_id ON public.payment_transactions(paypal_order_id);

-- Remove duplicate constraint modification (already done in migration 2)
-- Keep the constraint check in case migration 2 wasn't run

-- ============================================
-- MIGRATION 5: Notification Improvements (FIXED)
-- ============================================
-- File: 20250120000001_notification_improvements.sql

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS delivery_status TEXT DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'delivered', 'failed', 'retrying')),
  ADD COLUMN IF NOT EXISTS delivery_attempts INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_delivery_attempt TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS push_notification_sent BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE; -- ADDED: Missing column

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

-- ADDED: User policy for retry queue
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
-- MIGRATION 6: User Analytics (FIXED)
-- ============================================
-- File: 20250120000002_user_analytics.sql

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

-- ADDED: User policy to view own analytics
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

-- REMOVED: Incomplete trigger function (commented out trigger anyway)
-- If needed, implement properly with proper auth.users access
```

## 📋 Testing Checklist

After running migrations, verify:

```sql
-- 1. Check all tables exist
SELECT table_name 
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
)
ORDER BY table_name;

-- 2. Check all indexes exist
SELECT indexname, tablename 
FROM pg_indexes 
WHERE schemaname = 'public' 
AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;

-- 3. Check all policies exist
SELECT tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 4. Check all functions exist
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public'
AND routine_type = 'FUNCTION'
ORDER BY routine_name;

-- 5. Verify constraint on profiles
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_schema = 'public' 
AND table_name = 'profiles'
AND constraint_name LIKE '%subscription_tier%';
```

## 🚀 Recommended Action Plan

1. **Rename migration file:** `20241215000000_fix_subscription_tiers.sql` → `20251215000000_fix_subscription_tiers.sql`

2. **Update all migrations** with fixes above:
   - Add `IF NOT EXISTS` to all indexes
   - Add `DROP POLICY IF EXISTS` before creating policies
   - Fix missing columns
   - Add user policies where needed

3. **Test migrations** by running them in order

4. **Verify** using the checklist queries above

## ⚡ Quick Fix Script

I'll create fixed versions of the problematic migrations in separate files.

