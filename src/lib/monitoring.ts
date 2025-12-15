/**
 * Monitoring and Analytics Setup
 * Centralized configuration for error tracking, analytics, and monitoring
 */

// Sentry Error Tracking
export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  
  if (!dsn || import.meta.env.DEV) {
    // Don't initialize Sentry in development or if DSN is not provided
    return;
  }

  import('@sentry/react').then((Sentry) => {
    Sentry.init({
      dsn,
      integrations: [
        Sentry.browserTracingIntegration(),
        Sentry.replayIntegration({
          maskAllText: true,
          blockAllMedia: true,
        }),
      ],
      // Performance Monitoring
      tracesSampleRate: 1.0, // Adjust in production: 0.1 = 10% of transactions
      // Session Replay
      replaysSessionSampleRate: 0.1, // 10% of sessions
      replaysOnErrorSampleRate: 1.0, // 100% of sessions with errors
      
      environment: import.meta.env.MODE,
      enabled: import.meta.env.PROD,
      
      beforeSend(event, hint) {
        // Filter out sensitive data
        if (event.request) {
          delete event.request.cookies;
        }
        return event;
      },
    });
  }).catch((error) => {
    console.warn('Failed to initialize Sentry:', error);
  });
}

// Plausible Analytics
export function initPlausible() {
  const domain = import.meta.env.VITE_PLAUSIBLE_DOMAIN;
  
  if (!domain || import.meta.env.DEV) {
    // Don't initialize analytics in development or if domain is not provided
    return;
  }

  // Load Plausible script
  const script = document.createElement('script');
  script.defer = true;
  script.setAttribute('data-domain', domain);
  script.src = 'https://plausible.io/js/script.js';
  document.head.appendChild(script);
}

// Google Analytics (Alternative to Plausible)
export function initGoogleAnalytics() {
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  
  if (!measurementId || import.meta.env.DEV) {
    return;
  }

  // Load gtag script
  const script1 = document.createElement('script');
  script1.async = true;
  script1.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script1);

  const script2 = document.createElement('script');
  script2.innerHTML = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${measurementId}', {
      page_path: window.location.pathname,
    });
  `;
  document.head.appendChild(script2);
}

// Track page views for analytics
export function trackPageView(path: string) {
  // Plausible
  if (window.plausible) {
    window.plausible('pageview', { u: path });
  }

  // Google Analytics
  if (window.gtag) {
    window.gtag('config', import.meta.env.VITE_GA_MEASUREMENT_ID, {
      page_path: path,
    });
  }
}

// Track custom events
export function trackEvent(eventName: string, props?: Record<string, any>) {
  // Plausible
  if (window.plausible) {
    window.plausible(eventName, { props });
  }

  // Google Analytics
  if (window.gtag) {
    window.gtag('event', eventName, props);
  }
}

// Type declarations for window objects
declare global {
  interface Window {
    plausible?: (eventName: string, options?: { u?: string; props?: Record<string, any> }) => void;
    gtag?: (...args: any[]) => void;
  }
}

