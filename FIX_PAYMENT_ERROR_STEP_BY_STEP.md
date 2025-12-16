# Fix Payment Error - Step-by-Step Guide for Beginners

**Error Message:** "Unable to connect to payment service. This usually means the Edge Function is not deployed."

**Solution:** Deploy the `create-checkout-session` Edge Function to Supabase.

---

## ✅ **What I Fixed in the Code**

I've already updated your code to use the correct function name (`create-checkout-session` instead of `smart-responder`). Now you just need to deploy it!

---

## 📋 **Step-by-Step Instructions**

### **Step 1: Open Supabase Dashboard**

1. Click this link to go directly to your Supabase Functions page:
   **https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions**

2. **If you need to log in:**
   - Go to https://supabase.com
   - Click "Sign In" (top right)
   - Enter your email and password
   - Then click the link above again

---

### **Step 2: Create the Function**

1. On the Functions page, look for a button that says:
   - **"Create a new function"** OR
   - **"New Function"** OR
   - **"+"** (plus icon)

2. Click that button

3. A dialog or form will appear asking for:
   - **Function name:** Type exactly: `create-checkout-session`
   - (Make sure it matches exactly - no spaces, all lowercase with hyphens)

4. Click **"Create function"** or **"Create"**

---

### **Step 3: Copy the Function Code**

1. **Open the function code file:**
   - In your project folder, navigate to: `supabase/functions/create-checkout-session/index.ts`
   - Open this file in a text editor (VS Code, Notepad++, or any text editor)

2. **Select all the code:**
   - Press `Ctrl+A` (Windows) or `Cmd+A` (Mac) to select everything
   - Press `Ctrl+C` (Windows) or `Cmd+C` (Mac) to copy

3. **Paste into Supabase Dashboard:**
   - Go back to the Supabase Dashboard (where you created the function)
   - You should see a code editor
   - Click inside the editor
   - Press `Ctrl+V` (Windows) or `Cmd+V` (Mac) to paste
   - The code should appear in the editor

---

### **Step 4: Deploy the Function**

1. Look for a **"Deploy"** button (usually at the top or bottom of the page)
2. Click **"Deploy"**
3. Wait for it to finish (you'll see a loading indicator)
4. You should see a success message like "Function deployed successfully" ✅

---

### **Step 5: Set Up Stripe Secrets (Required)**

The function needs your Stripe API keys to work. Here's how to set them up:

#### **5a. Get Your Stripe Secret Key**

1. Go to: **https://dashboard.stripe.com/test/apikeys**
   - (If you're not logged in, sign in to Stripe)

2. Look for **"Secret key"** (it starts with `sk_test_`)
3. Click the **"Reveal"** or **"Show"** button next to it
4. Copy the entire key (it's long, make sure you get all of it)
5. Keep this copied - you'll need it in Step 5c

#### **5b. Get Your Stripe Price IDs**

1. Go to: **https://dashboard.stripe.com/test/products**

2. **If you don't have products yet, create them:**
   - Click **"Add product"**
   - **Product 1:**
     - Name: `Standard Plan`
     - Price: `$1.00`
     - Billing: `Recurring` → `Monthly`
     - Click **"Save product"**
   - **Product 2:**
     - Click **"Add product"** again
     - Name: `Plus Plan`
     - Price: `$5.00`
     - Billing: `Recurring` → `Monthly`
     - Click **"Save product"**

3. **Copy the Price IDs:**
   - For each product, you'll see a **"Price ID"** (starts with `price_`)
   - Copy both Price IDs
   - Keep them copied - you'll need them in Step 5c

#### **5c. Add Secrets to Supabase**

1. Go to: **https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/settings/functions**

2. Scroll down to find the **"Secrets"** section

3. **Add Secret 1:**
   - Click **"Add new secret"** or **"New secret"**
   - **Name:** `STRIPE_SECRET_KEY` (type exactly as shown)
   - **Value:** Paste your Stripe Secret Key (the `sk_test_...` one)
   - Click **"Save"** or **"Add"**

4. **Add Secret 2:**
   - Click **"Add new secret"** again
   - **Name:** `STRIPE_PRICE_ID_PREMIUM_10` (type exactly as shown)
   - **Value:** Paste your Standard Plan Price ID (the `price_...` one)
   - Click **"Save"** or **"Add"**

5. **Add Secret 3:**
   - Click **"Add new secret"** again
   - **Name:** `STRIPE_PRICE_ID_PREMIUM_30` (type exactly as shown)
   - **Value:** Paste your Plus Plan Price ID (the `price_...` one)
   - Click **"Save"** or **"Add"**

---

### **Step 6: Test the Payment**

1. Go back to your app: **http://localhost:5174/payment?tier=premium_10**

2. **Refresh the page** (press `F5` or click the refresh button)

3. Click **"Continue to Secure Checkout"**

4. **If it works:** You should be redirected to Stripe Checkout! ✅

5. **If you still see an error:**
   - Check the browser console (press `F12`, then look at the "Console" tab)
   - Make sure all 3 secrets are set correctly
   - Make sure the function name is exactly `create-checkout-session`

---

## 🔍 **Troubleshooting**

### **Error: "Function not found"**
- Make sure the function name is exactly `create-checkout-session` (no typos)
- Make sure you clicked "Deploy" after pasting the code

### **Error: "Missing authorization" or "401"**
- This is normal - it means the function exists but needs authentication
- The payment page should handle this automatically

### **Error: "STRIPE_SECRET_KEY is not set"**
- Go back to Step 5c
- Make sure you added all 3 secrets
- Make sure the secret names are exactly as shown (case-sensitive)

### **Error: "Invalid price ID"**
- Make sure you copied the Price IDs from Stripe (they start with `price_`)
- Make sure you created products in Stripe first (Step 5b)

---

## 📝 **Quick Checklist**

Before testing, make sure you've done all of these:

- [ ] Created the function `create-checkout-session` in Supabase
- [ ] Pasted the code from `supabase/functions/create-checkout-session/index.ts`
- [ ] Clicked "Deploy" and saw a success message
- [ ] Added secret: `STRIPE_SECRET_KEY` with your Stripe secret key
- [ ] Added secret: `STRIPE_PRICE_ID_PREMIUM_10` with your Standard Plan price ID
- [ ] Added secret: `STRIPE_PRICE_ID_PREMIUM_30` with your Plus Plan price ID
- [ ] Refreshed your payment page
- [ ] Clicked "Continue to Secure Checkout"

---

## 🎯 **Direct Links**

**Supabase Functions Page:**
https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/functions

**Supabase Secrets Page:**
https://supabase.com/dashboard/project/payxoaijlkvosfivrzqt/settings/functions

**Stripe API Keys:**
https://dashboard.stripe.com/test/apikeys

**Stripe Products:**
https://dashboard.stripe.com/test/products

---

## 💡 **What This Function Does**

The `create-checkout-session` function:
1. Receives your subscription tier choice (Standard or Plus)
2. Creates a secure Stripe Checkout session
3. Returns a URL that redirects you to Stripe's payment page
4. After payment, Stripe sends you back to your app

This is all done securely on Supabase's servers (not in your browser), which is why it needs to be deployed as an Edge Function.

---

## ✅ **Success Indicators**

You'll know it's working when:
- ✅ No error message appears on the payment page
- ✅ Clicking "Continue to Secure Checkout" redirects you to Stripe
- ✅ You see Stripe's payment form (with credit card fields, Apple Pay, etc.)

---

**Need more help?** Check the browser console (F12) for detailed error messages, or review the function logs in Supabase Dashboard.
