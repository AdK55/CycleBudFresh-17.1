# Step-by-Step: Running Migration in Supabase SQL Editor

## Option 2: Using Supabase Dashboard SQL Editor

### Step 1: Open Supabase Dashboard
1. Go to **https://app.supabase.com**
2. Sign in with your account
3. Select your project from the project list

### Step 2: Navigate to SQL Editor
1. In the left sidebar, look for **"SQL Editor"** (it has a database/query icon)
2. Click on **"SQL Editor"**
3. You should see a query editor interface

### Step 3: Create a New Query
1. Click the **"New query"** button (usually at the top right or top left)
2. A new blank query tab/editor will open
3. You'll see a text area where you can type or paste SQL

### Step 4: Open the Migration File
1. In your code editor (VS Code, Cursor, etc.), open:
   ```
   supabase/migrations/20250120000000_create_payment_system.sql
   ```
2. Select **ALL** the contents (Ctrl+A or Cmd+A)
3. Copy the contents (Ctrl+C or Cmd+C)

### Step 5: Paste into SQL Editor
1. Go back to the Supabase Dashboard (SQL Editor tab)
2. Click inside the **blank query editor** (the large text area)
3. Paste the copied SQL (Ctrl+V or Cmd+V)
4. You should see all the SQL statements appear in the editor

### Step 6: Run the Migration
1. Look for the **"Run"** button (usually green, at the bottom right of the editor)
2. OR press **Ctrl+Enter** (Windows/Linux) or **Cmd+Enter** (Mac)
3. Wait for the query to execute (you'll see a loading indicator)

### Step 7: Verify Success
1. Look for a success message at the bottom (usually green)
2. You should see something like: "Success. No rows returned" or "Success"
3. If there are errors, they'll appear in red - read them carefully

### Step 8: Verify Tables Were Created
1. In the left sidebar, click **"Table Editor"**
2. Look for these tables in the list:
   - `payment_intents`
   - `payment_transactions`
3. If you see both tables, the migration was successful!

## Visual Guide

```
Supabase Dashboard Layout:
┌─────────────────────────────────────────┐
│  [Logo]  Project Name          [User]  │
├──────────┬──────────────────────────────┤
│          │                              │
│  Sidebar │     Main Content Area        │
│          │                              │
│  • Table │   SQL Editor                 │
│    Editor│   ┌─────────────────────┐   │
│  • SQL   │   │                     │   │
│    Editor│   │  [Paste SQL here]   │   │
│  • Auth  │   │                     │   │
│  • ...   │   │                     │   │
│          │   └─────────────────────┘   │
│          │   [New query]  [Run]        │
└──────────┴──────────────────────────────┘
```

## Troubleshooting

### If you don't see "SQL Editor" in the sidebar:
- Make sure you're logged in
- Check that you've selected the correct project
- The SQL Editor might be under "Database" → "SQL Editor"

### If the "Run" button is grayed out:
- Make sure you've pasted SQL into the editor
- The editor should not be empty

### If you get an error:
- Read the error message carefully
- Common errors:
  - **"relation already exists"** → Tables already created, migration already run
  - **"permission denied"** → You need admin access
  - **"syntax error"** → Check if you copied the entire file correctly

### Alternative: Run Verification Query First
Before running the migration, you can check if tables already exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('payment_intents', 'payment_transactions');
```

If this returns 2 rows, the migration was already run!

## Quick Reference

**File to copy from:**
- `supabase/migrations/20250120000000_create_payment_system.sql`

**Where to paste:**
- Supabase Dashboard → SQL Editor → New Query → Paste here

**How to run:**
- Click "Run" button OR press Ctrl+Enter (Cmd+Enter on Mac)

**How to verify:**
- Table Editor → Look for `payment_intents` and `payment_transactions`

