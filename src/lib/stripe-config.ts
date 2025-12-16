/**
 * Stripe Configuration
 * Handles Stripe SDK initialization and configuration
 */

import { isStripeConfigured } from './env';

export interface StripeConfig {
  publishableKey: string;
  environment: 'test' | 'live';
}

/**
 * Gets Stripe configuration from environment variables
 * @returns Stripe configuration object or null if not configured
 */
export function getStripeConfig(): StripeConfig | null {
  if (!isStripeConfigured()) {
    return null;
  }

  const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';
  
  // Determine environment from publishable key
  // Test keys start with pk_test_, live keys start with pk_live_
  const environment = publishableKey.startsWith('pk_test_') ? 'test' : 'live';

  return {
    publishableKey,
    environment,
  };
}

/**
 * Checks if Stripe is in test mode
 * @returns True if using test keys
 */
export function isStripeTestMode(): boolean {
  const config = getStripeConfig();
  return config?.environment === 'test';
}

/**
 * Loads Stripe JavaScript SDK dynamically
 * @returns Promise that resolves when SDK is loaded
 */
export async function loadStripeSDK(): Promise<any> {
  // Check if already loaded
  if (window.Stripe) {
    return window.Stripe;
  }

  const config = getStripeConfig();
  if (!config) {
    throw new Error('Stripe Publishable Key not configured');
  }

  // Dynamically import Stripe.js
  const { loadStripe } = await import('@stripe/stripe-js');
  
  return loadStripe(config.publishableKey);
}

// Extend Window interface for Stripe SDK
declare global {
  interface Window {
    Stripe?: any;
  }
}

