# PayPal Business API Credentials Needed

## ✅ What You Have
- **Client ID**: You mentioned you have this

## ❌ What I Need From You

### 1. **Client Secret** (Required)
- **Location**: PayPal Developer Dashboard → Your App → Credentials → Secret
- **Purpose**: Server-side API calls (order creation, payment verification)
- **Security**: Must be kept secret, never exposed to client-side code
- **Where to get it**:
  1. Go to https://developer.paypal.com/
  2. Log in with your PayPal Business account
  3. Navigate to Dashboard → My Apps & Credentials
  4. Select your app (or create one)
  5. Under "REST API credentials", copy the "Secret"

### 2. **Environment** (Sandbox or Live)
- **Sandbox**: For testing (recommended to start)
- **Live**: For production
- **How to check**: In PayPal Developer Dashboard, you'll see "Sandbox" or "Live" mode

### 3. **PayPal Email** (Optional - for PayPal.me fallback)
- Your PayPal Business account email
- Used as fallback if API integration fails
- Already configured as `VITE_PAYPAL_EMAIL` if you have it

## Environment Variables to Set

### Client-Side (in `.env` or deployment platform)
```bash
VITE_PAYPAL_CLIENT_ID=your_client_id_here
VITE_PAYPAL_EMAIL=your-paypal@email.com  # Optional
```

### Server-Side (in Supabase Secrets - NEVER expose to client)
```bash
PAYPAL_CLIENT_SECRET=your_client_secret_here
PAYPAL_ENVIRONMENT=sandbox  # or 'live' for production
```

## Next Steps

Once you provide:
1. ✅ Client ID (you have this)
2. ❌ Client Secret (need this)
3. ❌ Environment (Sandbox/Live)

I will:
1. Update the code to use PayPal JavaScript SDK
2. Create server-side Supabase Edge Functions for secure payment processing
3. Implement proper payment verification
4. Add webhook support for automatic confirmations

## Security Notes

- ⚠️ **Client Secret must NEVER be in client-side code**
- ✅ Client Secret will be stored in Supabase Secrets (server-side only)
- ✅ All payment verification happens server-side
- ✅ Client ID is safe to expose (it's public)

## Testing

Once configured:
1. Use Sandbox credentials for testing
2. Test with PayPal Sandbox test accounts
3. Switch to Live credentials for production

