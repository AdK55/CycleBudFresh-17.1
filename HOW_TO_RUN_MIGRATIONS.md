# How to Run Migrations - Step by Step

## The Problem

You're getting the error: **"Could not find the table 'public.payment_transactions' in the schema cache"**

This means the migrations haven't been executed in your Supabase database yet.

## Solution: Run the Combined Migration

I've created a single file `RUN_ALL_MIGRATIONS.sql` that contains ALL migrations in the correct order.

### Step-by-Step Instructions

#### Step 1: Open Supabase Dashboard
1. Open your web browser
2. Go to: **https://app.supabase.com**
3. Sign in
4. Select your project

#### Step 2: Open SQL Editor
1. In the left sidebar, click **"SQL Editor"**
2. Click **"New query"** button (top right)

#### Step 3: Open the Migration File
1. In your code editor (Cursor/VS Code), open:
   ```
   RUN_ALL_MIGRATIONS.sql
   ```
2. Select **ALL** the contents (Ctrl+A or Cmd+A)
3. Copy (Ctrl+C or Cmd+C)

#### Step 4: Paste and Run
1. Go back to your browser (Supabase Dashboard)
2. Click in the **blank SQL editor** (the large text area)
3. Paste the SQL (Ctrl+V or Cmd+V)
4. You should see all the SQL statements appear

#### Step 5: Execute
1. Click the **green "Run"** button (bottom right)
2. OR press **Ctrl+Enter** (Windows) or **Cmd+Enter** (Mac)
3. Wait for execution (may take 10-30 seconds)

#### Step 6: Verify Success
1. Look for a **success message** at the bottom
2. You should see: **"Success. No rows returned"** or similar
3. At the end, you'll see a verification query result showing **"7 tables created"**

#### Step 7: Verify Tables Exist
1. In Supabase Dashboard, click **"Table Editor"** in the left sidebar
2. You should see these tables:
   - ✅ `profiles`
   - ✅ `tracked_persons`
   - ✅ `notifications`
   - ✅ `payment_intents`
   - ✅ `payment_transactions` ← **This is the one that was missing!**
   - ✅ `notification_retry_queue`
   - ✅ `user_analytics`

#### Step 8: Refresh Your App
1. Go back to your application
2. Refresh the page (F5)
3. The error should be **gone**!

## Troubleshooting

### If you get an error:

**Error: "relation already exists"**
- Some tables already exist - this is OK
- The migration uses `IF NOT EXISTS` so it's safe to run again
- Just continue - it will skip existing tables

**Error: "permission denied"**
- Make sure you're signed in as the project owner
- Or use the service role key

**Error: "syntax error"**
- Make sure you copied the ENTIRE file
- Check that there are no missing parts
- Try copying again

### If tables still don't appear:

1. **Refresh the Supabase Dashboard** (F5)
2. **Check Table Editor** - tables might take a moment to appear
3. **Run verification query** manually:
   ```sql
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name = 'payment_transactions';
   ```
   Should return 1 row

## What This Migration Does

The `RUN_ALL_MIGRATIONS.sql` file:
- ✅ Creates all 7 database tables
- ✅ Sets up Row Level Security (RLS) policies
- ✅ Creates all indexes for performance
- ✅ Creates all functions (receipt generation, cleanup, etc.)
- ✅ Sets up triggers for automatic updates
- ✅ Configures all constraints

## After Running

Once migrations are complete:
- ✅ Your app will work
- ✅ Payment system will function
- ✅ Notifications will work
- ✅ Analytics will track data
- ✅ Admin dashboard will show data

## Quick Checklist

- [ ] Opened Supabase Dashboard
- [ ] Opened SQL Editor → New query
- [ ] Opened `RUN_ALL_MIGRATIONS.sql` file
- [ ] Copied ALL contents
- [ ] Pasted into SQL Editor
- [ ] Clicked "Run" button
- [ ] Saw success message
- [ ] Verified tables in Table Editor
- [ ] Refreshed app - error gone!

## Still Having Issues?

If you're still getting errors:
1. Check the error message in Supabase SQL Editor
2. Make sure you copied the ENTIRE `RUN_ALL_MIGRATIONS.sql` file
3. Try running just the payment migration section if others already exist
4. Check Supabase project status (make sure it's active)

The key is: **You MUST run the SQL in Supabase Dashboard** - just having the files in your codebase isn't enough!

