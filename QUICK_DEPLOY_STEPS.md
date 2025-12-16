# 🚀 Quick Deploy Steps - Create Checkout Session Function

## ⚡ Fast Track (5 Minutes)

**Your function is NOT deployed yet. Follow these steps:**

### Step 1: Open Supabase Dashboard
👉 **Click this link:** https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions

### Step 2: Create the Function
1. Click **"Create a new function"** or **"New Function"** button
2. Function name: `create-checkout-session` (exactly this name)
3. Click **"Create function"**

### Step 3: Copy & Paste Code
1. **Open this file in your editor:** `supabase/functions/create-checkout-session/index.ts`
2. **Select ALL** the code (Ctrl+A)
3. **Copy** it (Ctrl+C)
4. **Paste** it into the Supabase Dashboard editor (Ctrl+V)

### Step 4: Deploy
1. Click **"Deploy"** button (usually top-right)
2. Wait for "Deployment successful" message
3. Function should show "Active" status

### Step 5: Verify Secrets (Already Done ✅)
Your secrets are already configured! But verify at:
👉 https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/settings/functions

Required secrets:
- ✅ `STRIPE_SECRET_KEY`
- ✅ `STRIPE_PRICE_ID_PREMIUM_10`
- ✅ `STRIPE_PRICE_ID_PREMIUM_30`
- ✅ `STRIPE_WEBHOOK_SECRET`

### Step 6: Test
1. **Run diagnostic:** `.\test-edge-function.ps1`
   - Should show "SUCCESS: Edge Function EXISTS (401)" instead of 404
2. **Refresh your app**
3. **Click "Continue to Secure Checkout"**
4. **Should redirect to Stripe Checkout!** ✅

---

## 🔍 Troubleshooting

### If you see "Function already exists":
- Click on `create-checkout-session` in the functions list
- Click "Edit" or "Deploy" to update it
- Make sure code matches `supabase/functions/create-checkout-session/index.ts`

### If deployment fails:
- Check browser console for errors
- Make sure you copied ALL the code (242 lines)
- Try refreshing the Supabase Dashboard page

### If function deploys but still shows 404:
- Wait 1-2 minutes for propagation
- Run `.\test-edge-function.ps1` again
- Check function logs in Supabase Dashboard

---

## 📋 Checklist

- [ ] Opened Supabase Dashboard functions page
- [ ] Created function named `create-checkout-session`
- [ ] Copied ALL code from `supabase/functions/create-checkout-session/index.ts`
- [ ] Pasted code into Supabase editor
- [ ] Clicked "Deploy"
- [ ] Saw "Deployment successful" message
- [ ] Function shows "Active" status
- [ ] Ran `.\test-edge-function.ps1` - shows 401 (not 404)
- [ ] Tested in app - redirects to Stripe Checkout

---

## 🆘 Still Having Issues?

1. **Check function logs:**
   - Go to: https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions/create-checkout-session/logs
   - Look for error messages

2. **Verify secrets are set:**
   - Go to: https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/settings/functions
   - Check all secrets exist

3. **Run diagnostic:**
   ```powershell
   .\test-edge-function.ps1
   ```

4. **Check browser console (F12):**
   - Look for detailed error messages
   - Check Network tab for failed requests

---

**Once deployed, the error message will disappear and payment will work!** 🎉
