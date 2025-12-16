/**
 * Platform Detection Utility
 * Detects if the app is running in a web browser or native mobile app
 * Used to enforce Apple/Google payment policies
 */

export type Platform = 'web' | 'ios' | 'android' | 'unknown';

export type PaymentMethod = 'stripe' | 'apple' | 'google';

/**
 * Detects the current platform
 * @returns Platform type: 'web', 'ios', 'android', or 'unknown'
 * 
 * IMPORTANT: This function determines if the app is running in:
 * - Web browser (desktop or mobile) → 'web' (Stripe allowed)
 * - Native iOS app or WebView → 'ios' (Apple IAP required)
 * - Native Android app or WebView → 'android' (Google Play Billing required)
 */
export function detectPlatform(): Platform {
  // Check if running in a native mobile app
  // Native apps typically have custom user agents or window properties
  if (typeof window === 'undefined') {
    return 'unknown';
  }

  // Check for explicit platform override (for testing)
  const explicitPlatform = (import.meta.env.VITE_PLATFORM_OVERRIDE as Platform | undefined);
  if (explicitPlatform === 'ios' || explicitPlatform === 'android' || explicitPlatform === 'web') {
    return explicitPlatform;
  }

  // Check for native app indicators
  const userAgent = window.navigator.userAgent || '';
  
  // Check for WebView indicators (comprehensive detection)
  // This is CRITICAL for App Store/Play Store compliance
  const isInWebView = 
    /(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(userAgent) || // iOS WebView (no Safari)
    /wv/i.test(userAgent) || // Android WebView
    /Version\/.*Chrome\/.*Mobile Safari/i.test(userAgent) === false && /iPhone|iPad|iPod/i.test(userAgent) || // iOS without Safari
    !!(window as any).ReactNativeWebView || // React Native WebView
    !!(window as any).webkit?.messageHandlers || // iOS native bridge
    !!(window as any).Android || // Android native bridge
    !!(window as any).cordova || // Apache Cordova
    !!(window as any).Capacitor || // Capacitor
    !!(window as any).Ionic; // Ionic
  
  // Check for standalone mode (PWA installed)
  const isStandalone = 
    (window.navigator as any).standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;
  
  // iOS detection
  const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;
  
  // Android detection
  const isAndroid = /Android/.test(userAgent);
  
  // If in WebView or standalone PWA on mobile, treat as native app
  // This is critical for App Store/Play Store compliance
  if (isInWebView) {
    if (isIOS) {
      return 'ios';
    }
    if (isAndroid) {
      return 'android';
    }
  }
  
  // Standalone PWA on mobile should also use IAP (App Store policy)
  if (isStandalone && (isIOS || isAndroid)) {
    return isIOS ? 'ios' : 'android';
  }
  
  // Regular mobile browser (Safari on iOS, Chrome on Android) → allow Stripe
  // This is correct: mobile browsers can use Stripe, only native apps need IAP
  if (isIOS && !isInWebView && !isStandalone) {
    return 'web'; // iOS Safari (web browser)
  }
  
  if (isAndroid && !isInWebView && !isStandalone) {
    return 'web'; // Android Chrome (web browser)
  }
  
  // Default to web for desktop browsers
  return 'web';
}

/**
 * Determines the allowed payment method for the current platform
 * @returns Payment method: 'stripe' for web, 'apple' for iOS, 'google' for Android
 */
export function getAllowedPaymentMethod(): PaymentMethod {
  const platform = detectPlatform();
  
  switch (platform) {
    case 'ios':
      return 'apple';
    case 'android':
      return 'google';
    case 'web':
    case 'unknown':
    default:
      return 'stripe';
  }
}

/**
 * Checks if Stripe payments are allowed on the current platform
 * @returns true if Stripe is allowed (web only), false otherwise
 */
export function isStripeAllowed(): boolean {
  const platform = detectPlatform();
  return platform === 'web' || platform === 'unknown';
}

/**
 * Checks if Apple IAP is required
 * @returns true if running on iOS native app
 */
export function isAppleIAPRequired(): boolean {
  return detectPlatform() === 'ios';
}

/**
 * Checks if Google Play Billing is required
 * @returns true if running on Android native app
 */
export function isGooglePlayBillingRequired(): boolean {
  return detectPlatform() === 'android';
}

/**
 * Gets a user-friendly message about payment requirements
 */
export function getPaymentRequirementMessage(): string {
  const platform = detectPlatform();
  
  switch (platform) {
    case 'ios':
      return 'In-app purchases must be made through the App Store. Please use Apple In-App Purchases.';
    case 'android':
      return 'In-app purchases must be made through Google Play. Please use Google Play Billing.';
    case 'web':
    case 'unknown':
    default:
      return 'Secure payment via Stripe Checkout.';
  }
}
