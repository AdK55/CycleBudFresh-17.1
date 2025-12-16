# 🚨 CRITICAL: Project ID Mismatch

## The Problem

You have **TWO different Supabase projects**:

1. **Project where function is deployed:** `tzejojjfpfnarmkfbimt`
   - Function `smart-responder` exists here
   - URL: `https://tzejojjfpfnarmkfbimt.supabase.co/functions/v1/smart-responder`

2. **Project your app is using:** `payxoaijlkvosfivrzqt`
   - This is in your `.env` file
   - App calls: `https://payxoaijlkvosfivrzqt.supabase.co/functions/v1/smart-responder`
   - **Function doesn't exist here!** ❌

## ✅ Solution Options

### Option 1: Use the Project Where Function Exists (Quick Fix)

**Update your `.env` file to use the project where the function is deployed:**

1. **Open `.env` file**
2. **Change:**
   ```bash
   # FROM:
   VITE_SUPABASE_URL=https://payxoaijlkvosfivrzqt.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIs... (key for payxoaijlkvosfivrzqt)
   
   # TO:
   VITE_SUPABASE_URL=https://tzejojjfpfnarmkfbimt.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIs... (key for tzejojjfpfnarmkfbimt)
   ```

3. **Get the correct API key:**
   - Go to: https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/settings/api
   - Copy the "anon public" key
   - Update `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env`

4. **Restart dev server:**
   ```powershell
   # Stop server (Ctrl+C)
   npm run dev
   ```

### Option 2: Deploy Function to Current Project (Better Long-term)

**Deploy the function to the project your app is using:**

1. **Go to:** https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions

2. **Create new function:**
   - Name: `smart-responder` (to match current code)
   - OR: `create-checkout-session` (then update frontend back)

3. **Copy code from:** `supabase/functions/create-checkout-session/index.ts`

4. **Deploy**

5. **Set secrets:**
   - Go to: https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/settings/functions
   - Add all required secrets

## 🎯 Recommended: Option 1 (Quick Fix)

Since your function is already deployed in `tzejojjfpfnarmkfbimt`, just update your `.env` file to use that project.

## 📋 Verification

After fixing:

1. **Run diagnostic:**
   ```powershell
   .\test-edge-function.ps1
   ```
   Should show 401 (function exists)

2. **Test in app:**
   - Payment should work!

## ⚠️ Important Notes

- Make sure you use the **anon key** from the SAME project as the URL
- Both URL and key must be from the same project
- The function must exist in that project
- Secrets must be set in that project
