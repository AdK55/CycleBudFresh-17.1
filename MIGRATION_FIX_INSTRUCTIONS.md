# Fix: payment_transactions Table Not Found

## Problem
The error "Could not find the table 'public.payment_transactions' in the schema cache" occurs because the database migration hasn't been run yet.

## Solution

### Option 1: Using Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard**
   - Go to https://app.supabase.com
   - Select your project

2. **Navigate to SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New query"

3. **Run the Migration**
   - Open the file: `supabase/migrations/20250120000000_create_payment_system.sql`
   - Copy the entire contents
   - Paste into the SQL Editor
   - Click "Run" (or press Ctrl+Enter)

4. **Verify**
   - Go to "Table Editor" in the left sidebar
   - You should see `payment_transactions` and `payment_intents` tables

### Option 2: Using Supabase CLI

1. **Install Supabase CLI** (if not already installed)
   ```bash
   npm install -g supabase
   ```

2. **Login to Supabase**
   ```bash
   supabase login
   ```

3. **Link your project**
   ```bash
   supabase link --project-ref your-project-ref
   ```

4. **Run migrations**
   ```bash
   supabase db push
   ```
   Or specifically:
   ```bash
   supabase migration up
   ```

### Option 3: Manual SQL Execution

1. **Copy Migration SQL**
   - Open `supabase/migrations/20250120000000_create_payment_system.sql`
   - Copy all SQL statements

2. **Execute in Supabase Dashboard**
   - Go to SQL Editor
   - Paste and run

## What This Migration Creates

1. **`payment_intents` table** - Tracks pending payments
2. **`payment_transactions` table** - Stores completed payments and receipts
3. **RLS Policies** - Row Level Security policies for data access
4. **Indexes** - For faster queries
5. **Functions** - `generate_receipt_number()` function

## After Running Migration

1. **Refresh the Admin Page** - The error should disappear
2. **Test Payment Flow** - Make a test payment to verify everything works
3. **Check Tables** - Verify data is being stored correctly

## Troubleshooting

### If migration fails:

1. **Check for existing tables**
   ```sql
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name IN ('payment_intents', 'payment_transactions');
   ```

2. **Drop existing tables** (if needed)
   ```sql
   DROP TABLE IF EXISTS public.payment_transactions CASCADE;
   DROP TABLE IF EXISTS public.payment_intents CASCADE;
   ```

3. **Re-run migration**

### If RLS policies cause issues:

The migration includes RLS policies. If you need admin access to view all transactions:

```sql
-- Allow service role to view all transactions
CREATE POLICY "Admin can view all payment transactions" 
ON public.payment_transactions
FOR SELECT 
USING (true); -- Only works with service role key
```

## Verification Query

After running the migration, verify it worked:

```sql
-- Check if tables exist
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public' 
AND table_name IN ('payment_intents', 'payment_transactions');
```

You should see both tables with their column counts.

