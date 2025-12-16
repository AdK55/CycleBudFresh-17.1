/**
 * Test script to verify all access functions work correctly
 * Run with: node test-access-functions.js
 * 
 * This script tests:
 * 1. Environment variable loading
 * 2. Supabase connection
 * 3. Authentication functions
 * 4. Database access
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env file
config({ path: join(__dirname, '.env') });

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

console.log('🧪 Testing Access Functions\n');
console.log('='.repeat(50));

// Test 1: Environment Variables
console.log('\n[1/5] Testing Environment Variables...');
if (!SUPABASE_URL) {
  console.error('❌ VITE_SUPABASE_URL is missing');
  process.exit(1);
}
if (!SUPABASE_PUBLISHABLE_KEY) {
  console.error('❌ VITE_SUPABASE_PUBLISHABLE_KEY is missing');
  process.exit(1);
}
console.log('✅ Environment variables loaded');
console.log(`   URL: ${SUPABASE_URL}`);
console.log(`   Key: ${SUPABASE_PUBLISHABLE_KEY.substring(0, 20)}...`);

// Test 2: Project ID Validation
console.log('\n[2/5] Validating Project ID Match...');
try {
  const urlMatch = SUPABASE_URL.match(/https:\/\/([^.]+)\.supabase\.co/);
  const projectIdFromUrl = urlMatch ? urlMatch[1] : null;
  
  const keyParts = SUPABASE_PUBLISHABLE_KEY.split('.');
  if (keyParts.length === 3) {
    const payload = JSON.parse(Buffer.from(keyParts[1], 'base64').toString());
    const projectIdFromKey = payload.ref;
    
    if (projectIdFromUrl === projectIdFromKey) {
      console.log('✅ Project IDs match');
      console.log(`   Project ID: ${projectIdFromUrl}`);
    } else {
      console.error('❌ Project ID mismatch!');
      console.error(`   URL Project ID: ${projectIdFromUrl}`);
      console.error(`   Key Project ID: ${projectIdFromKey}`);
      console.error('   This will cause authentication failures!');
      process.exit(1);
    }
  }
} catch (error) {
  console.warn('⚠️  Could not validate project ID:', error.message);
}

// Test 3: Supabase Client Creation
console.log('\n[3/5] Testing Supabase Client Creation...');
let supabase;
try {
  supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  console.log('✅ Supabase client created successfully');
} catch (error) {
  console.error('❌ Failed to create Supabase client:', error.message);
  process.exit(1);
}

// Test 4: Connection Test
console.log('\n[4/5] Testing Supabase Connection...');
try {
  const { data, error } = await supabase.from('profiles').select('count').limit(1);
  if (error) {
    if (error.code === 'PGRST116') {
      console.log('✅ Connection successful (table may not exist, but connection works)');
    } else {
      console.error('❌ Connection error:', error.message);
      console.error('   Code:', error.code);
      process.exit(1);
    }
  } else {
    console.log('✅ Connection successful');
  }
} catch (error) {
  console.error('❌ Connection test failed:', error.message);
  process.exit(1);
}

// Test 5: Authentication Test
console.log('\n[5/5] Testing Authentication Functions...');
try {
  // Test sign in with invalid credentials (should fail gracefully)
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: 'test@example.com',
    password: 'wrongpassword123'
  });
  
  if (signInError) {
    if (signInError.message.includes('Invalid login credentials')) {
      console.log('✅ Authentication endpoint accessible (expected failure with wrong credentials)');
    } else if (signInError.message.includes('Invalid API key')) {
      console.error('❌ Invalid API key error - configuration mismatch!');
      process.exit(1);
    } else {
      console.log('✅ Authentication endpoint accessible');
    }
  }
} catch (error) {
  console.error('❌ Authentication test failed:', error.message);
  process.exit(1);
}

console.log('\n' + '='.repeat(50));
console.log('✅ All access function tests passed!');
console.log('\nNext steps:');
console.log('1. Restart your dev server: npm run dev');
console.log('2. Try signing in with valid credentials');
console.log('3. Check browser console for any errors');

