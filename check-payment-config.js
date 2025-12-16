/**
 * Payment Configuration Diagnostic Script
 * Run this in browser console to check payment configuration
 */

console.log('=== Payment Configuration Diagnostic ===\n');

// Check environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

console.log('1. Environment Variables:');
console.log('   VITE_SUPABASE_URL:', supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : '❌ NOT SET');
console.log('   VITE_SUPABASE_PUBLISHABLE_KEY:', supabaseKey ? '✅ SET' : '❌ NOT SET');
console.log('   VITE_STRIPE_PUBLISHABLE_KEY:', stripeKey ? '✅ SET' : '⚠️ NOT SET (optional)');

// Validate Supabase URL
if (supabaseUrl) {
  console.log('\n2. Supabase URL Validation:');
  if (supabaseUrl.includes('github.com')) {
    console.error('   ❌ ERROR: Supabase URL contains "github.com"!');
    console.error('   This is the problem! Update your .env file.');
  } else if (supabaseUrl.includes('supabase.co')) {
    console.log('   ✅ Valid Supabase URL format');
  } else {
    console.warn('   ⚠️ URL format may be incorrect:', supabaseUrl);
  }
  
  // Check Edge Function URL
  const functionUrl = `${supabaseUrl}/functions/v1/create-checkout-session`;
  console.log('   Edge Function URL:', functionUrl);
  
  if (functionUrl.includes('github.com')) {
    console.error('   ❌ ERROR: Edge Function URL contains "github.com"!');
  }
}

// Test Edge Function availability
console.log('\n3. Testing Edge Function:');
if (supabaseUrl && supabaseKey) {
  const testUrl = `${supabaseUrl}/functions/v1/create-checkout-session`;
  fetch(testUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey,
    },
    body: JSON.stringify({ tier: 'premium_10', userId: 'test' }),
  })
    .then(async (res) => {
      console.log('   Status:', res.status, res.statusText);
      if (res.status === 401) {
        console.log('   ✅ Edge Function exists (401 = auth required, which is expected)');
      } else if (res.status === 404) {
        console.error('   ❌ Edge Function NOT FOUND (404) - Function not deployed!');
        console.error('   Deploy with: supabase functions deploy create-checkout-session');
      } else {
        const text = await res.text();
        console.log('   Response:', text.substring(0, 200));
      }
    })
    .catch((err) => {
      console.error('   ❌ Network Error:', err.message);
      if (err.message.includes('Failed to fetch')) {
        console.error('   This could mean:');
        console.error('   - Edge Function not deployed');
        console.error('   - CORS issue');
        console.error('   - Network connectivity problem');
      }
    });
} else {
  console.warn('   ⚠️ Cannot test - missing environment variables');
}

console.log('\n=== End Diagnostic ===');

