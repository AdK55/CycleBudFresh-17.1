/**
 * PayPal Configuration
 * Handles PayPal SDK initialization and configuration
 */

import { isPayPalConfigured, getPayPalClientId } from './env';

export interface PayPalConfig {
  clientId: string;
  environment: 'sandbox' | 'production';
  currency: string;
}

/**
 * Gets PayPal configuration from environment variables
 * @returns PayPal configuration object
 */
export function getPayPalConfig(): PayPalConfig | null {
  if (!isPayPalConfigured()) {
    return null;
  }

  const clientId = getPayPalClientId();
  
  // Determine environment from client ID or explicit env variable
  // Check for explicit environment setting first
  const envSetting = import.meta.env.VITE_PAYPAL_ENVIRONMENT;
  let environment: 'sandbox' | 'production';
  
  if (envSetting === 'live' || envSetting === 'production') {
    environment = 'production';
  } else if (envSetting === 'sandbox') {
    environment = 'sandbox';
  } else {
    // Auto-detect from client ID
    // Sandbox client IDs typically include 'sandbox' or are shorter
    // Live client IDs are longer (like the one provided: 80+ characters)
    environment = clientId.includes('sandbox') || clientId.length < 50
      ? 'sandbox' as const
      : 'production' as const;
  }

  return {
    clientId,
    environment,
    currency: 'USD',
  };
}

/**
 * Loads PayPal JavaScript SDK dynamically
 * @returns Promise that resolves when SDK is loaded
 */
export function loadPayPalSDK(): Promise<void> {
  return new Promise((resolve, reject) => {
    // Check if already loaded
    if (window.paypal) {
      resolve();
      return;
    }

    const config = getPayPalConfig();
    if (!config) {
      reject(new Error('PayPal Client ID not configured'));
      return;
    }

    // Load PayPal SDK with support for Google Pay, Apple Pay, and all payment methods
    // enable-funding: venmo,paylater,card - enables additional funding sources
    // components: buttons,marks,funding-eligibility - enables payment buttons and funding source detection
    const baseUrl = config.environment === 'production' 
      ? 'https://www.paypal.com' 
      : 'https://www.sandbox.paypal.com';
    const script = document.createElement('script');
    script.src = `${baseUrl}/sdk/js?client-id=${config.clientId}&currency=USD&intent=capture&enable-funding=venmo,paylater,card&components=buttons,marks,funding-eligibility`;
    script.async = true;
    
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load PayPal SDK'));
    
    document.head.appendChild(script);
  });
}

// Extend Window interface for PayPal SDK
declare global {
  interface Window {
    paypal?: {
      Buttons: any;
      HostedFields: any;
      [key: string]: any;
    };
  }
}

