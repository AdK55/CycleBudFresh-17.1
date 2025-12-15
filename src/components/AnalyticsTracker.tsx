/**
 * Analytics Tracker Component
 * Tracks user activity, location, and device information
 * Note: Users should be informed about data collection in privacy policy
 */

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { trackUserAnalytics, trackPageView, getUserIPAddress } from '@/lib/analytics-tracker';
import { supabase } from '@/integrations/supabase/client';

export function AnalyticsTracker() {
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!user) return;

    // Track initial page load with full analytics
    const trackInitialAnalytics = async () => {
      try {
        // Get IP address and location
        const ipAddress = await getUserIPAddress();
        
        // Get location from IP (via Edge Function)
        let locationData = {};
        if (ipAddress) {
          try {
            const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
            const { data: { session } } = await supabase.auth.getSession();
            
            if (session) {
              const locationResponse = await fetch(`${supabaseUrl}/functions/v1/get-user-location`, {
                method: 'GET',
                headers: {
                  'Authorization': `Bearer ${session.access_token}`,
                  'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
                },
              });

              if (locationResponse.ok) {
                locationData = await locationResponse.json();
              }
            }
          } catch (error) {
            console.error('Error fetching location:', error);
          }
        }

        // Track analytics
        await trackUserAnalytics(user.id, {
          ip_address: ipAddress || undefined,
          ...locationData,
        });
      } catch (error) {
        console.error('Error tracking analytics:', error);
      }
    };

    trackInitialAnalytics();
  }, [user]);

  // Track page views on route change
  useEffect(() => {
    if (!user) return;

    trackPageView(user.id, location.pathname);
  }, [location.pathname, user]);

  return null; // This component doesn't render anything
}

