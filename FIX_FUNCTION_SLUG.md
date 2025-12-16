# 🔧 Fix Function Slug Issue - CRITICAL

## ⚠️ The Problem

Your function's **slug** is `smart-responder`, but your app was calling `create-checkout-session`. 

**What's a slug?** The slug is the actual endpoint name in the URL. It's set when you CREATE the function and CANNOT be changed later.

- ❌ **Display Name:** `create-checkout-session` (just a label, doesn't affect URL)
- ✅ **Slug:** `smart-responder` (this is the actual URL endpoint)

## ✅ Quick Fix Applied

I've updated your frontend code to call `smart-responder` instead of `create-checkout-session`. 

**This should work NOW!** Try your payment flow again.

---

## 🎯 Proper Fix (Recommended)

For a cleaner solution, you should recreate the function with the correct slug:

### Step 1: Delete Current Function

1. Go to: https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions
2. Click on `create-checkout-session` (or `smart-responder`)
3. Go to **Settings** or **Details** tab
4. Click **Delete** or **Remove** function
5. Confirm deletion

### Step 2: Create New Function with Correct Slug

1. Click **"Deploy a new function"** button
2. **Function name:** `create-checkout-session` (this will set the slug correctly)
3. Click **"Create function"**

### Step 3: Copy Code

1. Open: `supabase/functions/create-checkout-session/index.ts`
2. Select ALL code (Ctrl+A)
3. Copy (Ctrl+C)
4. Paste into Supabase editor (Ctrl+V)

### Step 4: Deploy

1. Click **"Deploy"**
2. Wait for success message
3. Verify slug is `create-checkout-session` in Details tab

### Step 5: Revert Frontend Code

After recreating the function, update the frontend back to `create-checkout-session`:

In `src/hooks/usePayment.tsx` line 69, change:
```typescript
// Change back to:
const functionUrl = `${supabaseUrl}/functions/v1/create-checkout-session`;
```

---

## 📋 Verification

After recreating the function:

1. **Check Details tab:**
   - Slug should be: `create-checkout-session`
   - URL should be: `.../functions/v1/create-checkout-session`

2. **Test:**
   ```powershell
   .\test-edge-function.ps1
   ```
   Should show 401 (function exists)

3. **Test in app:**
   - Payment should work!

---

## 🔍 Why This Happened

When you first created the function, you likely:
- Used a template or example function named `smart-responder`
- Or created it with that name initially
- Then changed the "Name" field, but the slug stayed the same

**Key Point:** The slug (endpoint URL) is set when you CREATE the function and cannot be changed. Only the display "Name" can be changed.

---

## ✅ Current Status

- ✅ **Frontend updated** to call `smart-responder` (works now!)
- ⚠️ **Function slug** is still `smart-responder` (should be `create-checkout-session`)
- 📝 **Recommendation:** Recreate function with correct slug for cleaner code

**Your payment should work now with the quick fix!** 🎉
