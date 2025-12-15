# Payment Transactions Table Error - Diagnosis & Recommendations

## Error Message
```
Error: Could not find the table 'public.payment_transactions' in the schema cache
```

## Root Cause Analysis

### Primary Issue
The `payment_transactions` table **does not exist** in your Supabase database. This is a **migration execution problem**, not a code problem.

### Why This Happens

1. **Migration Not Executed** (Most Likely)
   - The migration file `20250120000000_create_payment_system.sql` exists in your codebase
   - But it hasn't been run against your Supabase database
   - Supabase PostgREST (the API layer) maintains a schema cache
   - When the table doesn't exist, PostgREST returns this error

2. **Schema Cache Stale** (Less Likely)
   - Migration was run but Supabase schema cache is stale
   - PostgREST needs to refresh its schema cache

3. **RLS Policy Issue** (Possible)
   - Table exists but RLS policies prevent visibility
   - Admin user doesn't have proper permissions

## Diagnostic Steps

### Step 1: Check if Table Exists

Run this SQL query in your Supabase SQL Editor:

```sql
-- Check if tables exist
SELECT 
  table_name,
  table_schema,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_name = t.table_name 
   AND table_schema = t.table_schema) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public' 
AND table_name IN ('payment_intents', 'payment_transactions')
ORDER BY table_name;
```

**Expected Result if Migration Ran:**
- Should return 2 rows (one for each table)
- Column counts should be: payment_intents (14 columns), payment_transactions (13 columns)

**If Empty Result:**
- Migration has NOT been run → **Go to Solution 1**

### Step 2: Check Migration History

```sql
-- Check Supabase migration history (if using Supabase CLI)
SELECT * FROM supabase_migrations.schema_migrations 
ORDER BY version DESC 
LIMIT 10;
```

**If migration `20250120000000_create_payment_system` is NOT in the list:**
- Migration hasn't been applied → **Go to Solution 1**

### Step 3: Check RLS Policies

```sql
-- Check if RLS is enabled and policies exist
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE schemaname = 'public' 
AND tablename IN ('payment_intents', 'payment_transactions');
```

**Expected Result:**
- Should show 3 policies for `payment_intents`
- Should show 3 policies for `payment_transactions`

**If Empty:**
- Migration hasn't been run → **Go to Solution 1**

## Solutions

### ✅ Solution 1: Run the Migration (REQUIRED)

**Option A: Via Supabase Dashboard (Recommended for Quick Fix)**

1. Open [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **SQL Editor** → Click **New query**
4. Open `supabase/migrations/20250120000000_create_payment_system.sql`
5. Copy **ALL** SQL content
6. Paste into SQL Editor
7. Click **Run** (or press `Ctrl+Enter`)
8. Verify success message appears

**Option B: Via Supabase CLI (Recommended for Production)**

```bash
# 1. Install Supabase CLI (if not installed)
npm install -g supabase

# 2. Login to Supabase
supabase login

# 3. Link your project (get project-ref from Supabase dashboard URL)
supabase link --project-ref your-project-ref

# 4. Push all migrations
supabase db push

# OR run specific migration
supabase migration up
```

**Option C: Manual SQL Execution**

1. Copy entire contents of `supabase/migrations/20250120000000_create_payment_system.sql`
2. Paste into Supabase SQL Editor
3. Execute

### ✅ Solution 2: Refresh Schema Cache (If Table Exists)

If the table exists but you still get the error:

```sql
-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
```

Or restart your Supabase project (Settings → Restart Project)

### ✅ Solution 3: Add Admin Policy (If RLS Issue)

If you need admin users to view ALL transactions (not just their own):

```sql
-- Create admin policy for viewing all payment transactions
CREATE POLICY "Admin can view all payment transactions" 
ON public.payment_transactions
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND subscription_tier IN ('premium_10', 'premium_100')
  )
  OR auth.jwt() ->> 'role' = 'service_role'
);
```

**Note:** This assumes you have a way to identify admin users. Adjust the condition as needed.

## Verification After Fix

### 1. Verify Tables Exist

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('payment_intents', 'payment_transactions');
```

Should return 2 rows.

### 2. Verify RLS Policies

```sql
SELECT tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('payment_intents', 'payment_transactions');
```

Should return 6 policies total.

### 3. Test Query

```sql
-- Test query (should return empty if no data, but no error)
SELECT COUNT(*) FROM public.payment_transactions;
```

Should return `0` (no error).

### 4. Refresh Admin Page

- Refresh your browser
- Error should disappear
- Payment statistics should show (even if $0.00)

## Prevention Recommendations

### 1. **Automated Migration Deployment**

Set up CI/CD to automatically run migrations:

```yaml
# Example GitHub Actions workflow
name: Deploy Migrations
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: supabase/setup-cli@v1
      - run: supabase db push
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
          SUPABASE_DB_PASSWORD: ${{ secrets.SUPABASE_DB_PASSWORD }}
```

### 2. **Migration Checklist**

Before deploying:
- [ ] All migration files reviewed
- [ ] Migrations tested in local/staging environment
- [ ] Migration order verified (check timestamps)
- [ ] Backup database before running migrations
- [ ] Verify migrations run successfully
- [ ] Test application after migration

### 3. **Error Handling Improvements**

The code already has error handling, but consider:

```typescript
// Add retry logic for schema cache issues
const fetchPaymentsWithRetry = async (retries = 3) => {
  for (let i = 0; i < retries; i++) {
    try {
      return await fetchPayments();
    } catch (error) {
      if (error.message.includes('schema cache') && i < retries - 1) {
        // Wait and retry
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
        continue;
      }
      throw error;
    }
  }
};
```

### 4. **Database Health Check**

Add a health check endpoint:

```typescript
// Check if required tables exist
const checkDatabaseHealth = async () => {
  const requiredTables = [
    'payment_intents',
    'payment_transactions',
    'profiles',
    'tracked_persons'
  ];
  
  const checks = await Promise.all(
    requiredTables.map(async (table) => {
      const { error } = await supabase
        .from(table)
        .select('id')
        .limit(1);
      
      return {
        table,
        exists: !error || !error.message.includes('could not find'),
        error: error?.message
      };
    })
  );
  
  return checks;
};
```

## Summary

**The Problem:**
- Migration file exists but hasn't been executed on your database
- Supabase PostgREST can't find the table in its schema cache

**The Solution:**
1. **Run the migration** using Supabase Dashboard SQL Editor (fastest)
2. **Verify** tables exist using verification queries
3. **Refresh** your admin page

**Prevention:**
- Set up automated migration deployment
- Add database health checks
- Document migration process

## Quick Fix Command

If you have Supabase CLI set up:

```bash
supabase db push
```

This will apply all pending migrations to your database.

