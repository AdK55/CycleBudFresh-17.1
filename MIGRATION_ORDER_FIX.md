# Fix: "profiles table does not exist" Error

## Problem

You're getting this error:
```
ERROR: 42P01: relation "public.profiles" does not exist
```

This happens because you're trying to run the **payment migration** (`20250120000000_create_payment_system.sql`) **before** running the **initial migration** that creates the `profiles` table.

## Solution: Run Migrations in Order

You need to run migrations **in chronological order**. Here's the correct order:

### Step 1: Run the Initial Migration First

The initial migration creates the `profiles` table and other base tables.

**File:** `supabase/migrations/20251214183844_445e1dfe-0c48-4bc8-887a-2a79ef67a371.sql`

1. Open this file in your code editor
2. Copy **ALL** its contents
3. Go to Supabase Dashboard → SQL Editor → New query
4. Paste and run it
5. **Wait for success message**

### Step 2: Then Run Payment Migration

**File:** `supabase/migrations/20250120000000_create_payment_system.sql`

1. Open this file
2. Copy **ALL** its contents
3. Go to Supabase Dashboard → SQL Editor → New query
4. Paste and run it
5. **Wait for success message**

### Step 3: Run Other Migrations (If Needed)

Run these in order if they exist:

1. `20250115000000_create_notifications.sql`
2. `20250120000001_notification_improvements.sql`
3. `20250120000002_user_analytics.sql`

## Quick Fix: Run All Migrations at Once

If you want to run everything in one go, create a new query in Supabase SQL Editor and paste **ALL** migrations in order:

```sql
-- ============================================
-- MIGRATION 1: Initial Schema (Run First!)
-- ============================================
-- [Paste contents of 20251214183844_445e1dfe-0c48-4bc8-887a-2a79ef67a371.sql here]

-- ============================================
-- MIGRATION 2: Payment System
-- ============================================
-- [Paste contents of 20250120000000_create_payment_system.sql here]

-- ============================================
-- MIGRATION 3: Notifications
-- ============================================
-- [Paste contents of 20250115000000_create_notifications.sql here]

-- ============================================
-- MIGRATION 4: Notification Improvements
-- ============================================
-- [Paste contents of 20250120000001_notification_improvements.sql here]

-- ============================================
-- MIGRATION 5: User Analytics
-- ============================================
-- [Paste contents of 20250120000002_user_analytics.sql here]
```

## Verify Tables Exist

After running migrations, verify tables were created:

```sql
-- Check if all tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'profiles',
  'tracked_persons',
  'payment_intents',
  'payment_transactions',
  'notifications',
  'user_analytics'
)
ORDER BY table_name;
```

You should see **6 rows** (one for each table).

## Why This Happened

The payment migration tries to **modify** the `profiles` table:
```sql
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_subscription_tier_check;
```

But if the `profiles` table doesn't exist yet, you get the error.

**Solution:** Always run migrations in order, starting with the one that creates the base tables.

## Migration Order Summary

1. ✅ **First:** `20251214183844_445e1dfe-0c48-4bc8-887a-2a79ef67a371.sql` (creates profiles, tracked_persons)
2. ✅ **Second:** `20250115000000_create_notifications.sql` (creates notifications)
3. ✅ **Third:** `20250120000000_create_payment_system.sql` (creates payment tables, modifies profiles)
4. ✅ **Fourth:** `20250120000001_notification_improvements.sql` (improves notifications)
5. ✅ **Fifth:** `20250120000002_user_analytics.sql` (creates analytics tables)

## Next Steps

1. **Stop** - Don't run the payment migration yet
2. **Run** the initial migration first (`20251214183844_445e1dfe-0c48-4bc8-887a-2a79ef67a371.sql`)
3. **Then** run the payment migration
4. **Verify** tables exist using the verification query above

