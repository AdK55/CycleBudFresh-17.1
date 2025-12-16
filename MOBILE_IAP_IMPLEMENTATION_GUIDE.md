# Mobile IAP Implementation Guide

**Status:** ✅ Backend Infrastructure Ready | ⚠️ Native Apps Required

---

## Overview

This guide explains how to implement Apple In-App Purchases (iOS) and Google Play Billing (Android) for native mobile apps, while maintaining the existing Stripe integration for web.

---

## Current Implementation Status

### ✅ **Completed (Backend Infrastructure)**

1. **Platform Detection** (`src/lib/platform-detection.ts`)
   - Detects web vs iOS vs Android
   - Enforces payment method restrictions
   - Prevents Stripe usage in mobile app contexts

2. **Database Schema** (`supabase/migrations/20250124000000_add_payment_provider_tracking.sql`)
   - Added `payment_provider` field: `'stripe' | 'apple' | 'google'`
   - Added Apple IAP tracking fields
   - Added Google Play Billing tracking fields

3. **Edge Functions Created:**
   - ✅ `verify-apple-receipt` - Verifies iOS purchases
   - ✅ `verify-google-purchase` - Verifies Android purchases

4. **Payment Hook Updated** (`src/hooks/usePayment.tsx`)
   - Platform detection before Stripe checkout
   - Blocks Stripe in iOS/Android contexts
   - Shows appropriate error messages

5. **Payment Page Updated** (`src/pages/PaymentPage.tsx`)
   - Shows compliance warnings for mobile
   - Disables Stripe checkout in mobile contexts
   - Displays appropriate messages

---

## What's Required for Native Mobile Apps

### ⚠️ **Native App Development Required**

The Edge Functions are ready, but you need to:

1. **Build Native iOS App** (Swift/SwiftUI)
   - Implement StoreKit 2 for IAP
   - Call `verify-apple-receipt` Edge Function
   - Update Supabase profile with purchase

2. **Build Native Android App** (Kotlin/Java)
   - Implement Google Play Billing Library
   - Call `verify-google-purchase` Edge Function
   - Update Supabase profile with purchase

**Note:** These Edge Functions cannot be called from a web app. They are designed to be called from native iOS/Android apps only.

---

## Edge Function Deployment

### Deploy Apple IAP Verification Function

1. **Go to Supabase Dashboard:**
   - https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/functions

2. **Create New Function:**
   - Name: `verify-apple-receipt`
   - Copy code from: `supabase/functions/verify-apple-receipt/index.ts`
   - Deploy

3. **Set Secrets:**
   - Go to: Settings → Edge Functions → Secrets
   - Add: `APPLE_SHARED_SECRET` (optional, but recommended)
     - Get from: App Store Connect → Your App → App-Specific Shared Secret

### Deploy Google Play Verification Function

1. **Create New Function:**
   - Name: `verify-google-purchase`
   - Copy code from: `supabase/functions/verify-google-purchase/index.ts`
   - Deploy

2. **Set Secrets:**
   - Add: `GOOGLE_SERVICE_ACCOUNT_KEY` (required)
     - Create Google Cloud service account
     - Grant Google Play Developer API access
     - Download JSON key file
     - Paste entire JSON as secret value

---

## Database Migration

Run the migration to add payment provider tracking:

1. **Go to Supabase Dashboard:**
   - https://supabase.com/dashboard/project/tzejojjfpfnarmkfbimt/sql/new

2. **Copy and run:**
   - `supabase/migrations/20250124000000_add_payment_provider_tracking.sql`

This adds:
- `payment_provider` column to `profiles` table
- Apple IAP tracking fields
- Google Play Billing tracking fields
- Indexes for performance

---

## iOS Implementation (Swift/SwiftUI)

### Step 1: Set Up App Store Connect

1. Create products in App Store Connect
2. Product IDs should match mapping in Edge Function:
   - `com.cyclebud.premium_10` → `premium_10`
   - `com.cyclebud.premium_30` → `premium_30`
   - `com.cyclebud.forever` → `forever`

### Step 2: Implement StoreKit 2

```swift
import StoreKit

// Load products
let productIDs = ["com.cyclebud.premium_10", "com.cyclebud.premium_30", "com.cyclebud.forever"]
let products = try await Product.products(for: productIDs)

// Purchase
let result = try await product.purchase()

// Get receipt
guard case .success(let verification) = result else { return }
let receipt = verification.receipt

// Verify with Supabase Edge Function
await verifyReceiptWithSupabase(receipt: receipt)
```

### Step 3: Call Edge Function

```swift
func verifyReceiptWithSupabase(receipt: Data) async {
    let url = URL(string: "https://tzejojjfpfnarmkfbimt.supabase.co/functions/v1/verify-apple-receipt")!
    var request = URLRequest(url: url)
    request.httpMethod = "POST"
    request.setValue("Bearer \(userToken)", forHTTPHeaderField: "Authorization")
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    
    let body = ["receiptData": receipt.base64EncodedString()]
    request.httpBody = try? JSONSerialization.data(withJSONObject: body)
    
    let (data, _) = try await URLSession.shared.data(for: request)
    // Handle response
}
```

---

## Android Implementation (Kotlin)

### Step 1: Set Up Google Play Console

1. Create products in Google Play Console
2. Product IDs should match mapping in Edge Function:
   - `premium_10` → `premium_10`
   - `premium_30` → `premium_30`
   - `forever` → `forever`

### Step 2: Implement Google Play Billing

```kotlin
val billingClient = BillingClient.newBuilder(context)
    .setListener(purchasesUpdatedListener)
    .enablePendingPurchases()
    .build()

// Query products
val productList = listOf(
    QueryProductDetailsParams.Product.newBuilder()
        .setProductId("premium_10")
        .setProductType(BillingClient.ProductType.SUBS)
        .build()
)

// Launch purchase flow
billingClient.launchBillingFlow(activity, billingFlowParams)
```

### Step 3: Call Edge Function

```kotlin
suspend fun verifyPurchaseWithSupabase(
    packageName: String,
    productId: String,
    purchaseToken: String
) {
    val url = "https://tzejojjfpfnarmkfbimt.supabase.co/functions/v1/verify-google-purchase"
    val request = Request.Builder()
        .url(url)
        .post(jsonBody)
        .addHeader("Authorization", "Bearer $userToken")
        .build()
    
    // Handle response
}
```

---

## Unified Entitlement System

All payment methods (Stripe, Apple IAP, Google Play) update the same Supabase profile:

```typescript
// All payment methods update the same fields:
{
  subscription_tier: 'premium_10' | 'premium_30' | 'forever',
  payment_provider: 'stripe' | 'apple' | 'google',
  subscription_status: 'active',
  // ... other fields
}
```

This ensures:
- ✅ Single source of truth for user access
- ✅ Works across web, iOS, and Android
- ✅ No duplicate subscription logic

---

## Testing

### Test Apple IAP (Sandbox)

1. Use sandbox test account in App Store Connect
2. Test purchases in iOS Simulator or device
3. Check Edge Function logs in Supabase Dashboard

### Test Google Play Billing

1. Use test accounts in Google Play Console
2. Test purchases in Android Emulator or device
3. Check Edge Function logs in Supabase Dashboard

---

## Compliance Checklist

- ✅ Platform detection prevents Stripe in mobile contexts
- ✅ Edge Functions ready for Apple IAP verification
- ✅ Edge Functions ready for Google Play verification
- ✅ Database schema supports all payment providers
- ✅ Unified entitlement system implemented
- ⚠️ Native iOS app needs to be built
- ⚠️ Native Android app needs to be built

---

## Next Steps

1. **For Web:** ✅ Already compliant - no changes needed
2. **For iOS:** Build native app → Implement StoreKit 2 → Call Edge Function
3. **For Android:** Build native app → Implement Play Billing → Call Edge Function

---

## Support

- **Apple IAP Docs:** https://developer.apple.com/in-app-purchase/
- **Google Play Billing Docs:** https://developer.android.com/google/play/billing
- **Supabase Edge Functions:** https://supabase.com/docs/guides/functions
