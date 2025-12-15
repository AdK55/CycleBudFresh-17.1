# How to Access Supabase Dashboard

## What is Supabase Dashboard?

The Supabase Dashboard is a **web-based interface** where you manage your Supabase project. It's **NOT** in your code editor - it's a **website** you access through your web browser.

## Step-by-Step: Accessing Supabase Dashboard

### Step 1: Open Your Web Browser
- Open **Chrome**, **Firefox**, **Edge**, or any web browser
- **NOT** your code editor (VS Code, Cursor, etc.)

### Step 2: Go to Supabase Website
1. In your browser's address bar, type:
   ```
   https://app.supabase.com
   ```
2. Press **Enter**

### Step 3: Sign In
1. If you're not already signed in, you'll see a login page
2. Sign in with:
   - Your **email** and **password** (if you created an account)
   - OR **GitHub** (if you signed up with GitHub)
   - OR **Google** (if you signed up with Google)

### Step 4: Select Your Project
1. After signing in, you'll see a list of your Supabase projects
2. Click on your project name (the one you're using for this app)
3. If you only have one project, it might open automatically

### Step 5: Navigate to SQL Editor
Once you're in your project, you'll see a **left sidebar** with menu items:

```
┌─────────────────────────────┐
│  [Supabase Logo]            │
│                             │
│  📊 Table Editor            │
│  🔍 SQL Editor    ← Click here!
│  🔐 Authentication          │
│  📡 API                     │
│  ⚙️  Settings               │
│  ...                        │
└─────────────────────────────┘
```

Click on **"SQL Editor"** in the left sidebar.

### Step 6: Create New Query
1. You'll see the SQL Editor interface
2. Click the **"New query"** button (usually at the top)
3. A blank editor will appear

### Step 7: Paste Your SQL
1. Go back to your code editor (Cursor/VS Code)
2. Open `supabase/migrations/20250120000000_create_payment_system.sql`
3. Select all (Ctrl+A) and copy (Ctrl+C)
4. Go back to your browser (Supabase Dashboard)
5. Click in the blank SQL editor
6. Paste (Ctrl+V)

### Step 8: Run the Query
- Click the **"Run"** button (green button, usually bottom right)
- OR press **Ctrl+Enter**

## Visual Guide

```
Your Computer:
┌─────────────────────────────────────────┐
│                                         │
│  1. Open Browser (Chrome/Firefox)      │
│     ↓                                    │
│  2. Go to: app.supabase.com             │
│     ↓                                    │
│  3. Sign In                             │
│     ↓                                    │
│  4. Select Your Project                 │
│     ↓                                    │
│  5. Click "SQL Editor" (left sidebar)   │
│     ↓                                    │
│  6. Click "New query"                   │
│     ↓                                    │
│  7. Paste SQL from your code file       │
│     ↓                                    │
│  8. Click "Run"                         │
│                                         │
└─────────────────────────────────────────┘
```

## Don't Have a Supabase Account?

If you don't have a Supabase account yet:

1. Go to **https://app.supabase.com**
2. Click **"Start your project"** or **"Sign Up"**
3. Create an account (free tier available)
4. Create a new project
5. Wait for project to be set up (takes a few minutes)
6. Then follow the steps above

## Can't Find Your Project?

If you can't see your project:

1. Check you're signed into the correct account
2. Check your email for Supabase project invitations
3. If you're working with a team, ask the project owner to invite you
4. The project might be in a different organization

## Alternative: Using Supabase CLI (If Dashboard Doesn't Work)

If you can't access the dashboard, you can use the command line:

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link your project (get project-ref from Supabase dashboard URL)
supabase link --project-ref your-project-ref

# Push migrations
supabase db push
```

## Quick Checklist

- [ ] Opened web browser (not code editor)
- [ ] Went to https://app.supabase.com
- [ ] Signed in to Supabase
- [ ] Selected my project
- [ ] Clicked "SQL Editor" in left sidebar
- [ ] Clicked "New query"
- [ ] Pasted SQL from migration file
- [ ] Clicked "Run" button

## Still Confused?

The Supabase Dashboard is:
- ✅ A **website** (like Google, Facebook, etc.)
- ✅ Accessed through your **web browser**
- ✅ Where you manage your database online
- ❌ **NOT** in your code editor
- ❌ **NOT** a local application

Think of it like:
- **GitHub** = website to manage code
- **Supabase Dashboard** = website to manage your database

