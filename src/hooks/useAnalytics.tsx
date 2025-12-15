import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView, trackEvent } from '@/lib/monitoring';

/**
 * Hook to automatically track page views on route changes
 * Use this in your App component or route components
 */
export function useAnalytics() {
  const location = useLocation();

  useEffect(() => {
    // Track page view on route change
    trackPageView(location.pathname + location.search);
  }, [location]);
}

/**
 * Hook to track custom events
 * @example
 * const { track } = useEventTracking();
 * track('button_click', { button_name: 'subscribe' });
 */
export function useEventTracking() {
  return {
    track: trackEvent,
  };
}

