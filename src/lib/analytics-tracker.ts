/**
 * User Analytics Tracking
 * Tracks user activity, location, device information, and other analytics data
 * Note: This data collection should comply with privacy laws (GDPR, CCPA, etc.)
 * and users should be informed about data collection in your privacy policy.
 */

import { supabase } from '@/integrations/supabase/client';

interface AnalyticsData {
  ip_address?: string;
  user_agent?: string;
  device_type?: 'desktop' | 'mobile' | 'tablet';
  browser?: string;
  os?: string;
  country?: string;
  city?: string;
  region?: string;
  timezone?: string;
  referrer?: string;
  landing_page?: string;
  metadata?: Record<string, any>;
}

/**
 * Detect device type from user agent
 */
function detectDeviceType(userAgent: string): 'desktop' | 'mobile' | 'tablet' {
  const ua = userAgent.toLowerCase();
  if (/tablet|ipad|playbook|silk/i.test(ua)) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

/**
 * Detect browser from user agent
 */
function detectBrowser(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes('chrome') && !ua.includes('edg')) return 'Chrome';
  if (ua.includes('firefox')) return 'Firefox';
  if (ua.includes('safari') && !ua.includes('chrome')) return 'Safari';
  if (ua.includes('edg')) return 'Edge';
  if (ua.includes('opera') || ua.includes('opr')) return 'Opera';
  return 'Unknown';
}

/**
 * Detect OS from user agent
 */
function detectOS(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes('windows')) return 'Windows';
  if (ua.includes('mac')) return 'macOS';
  if (ua.includes('linux')) return 'Linux';
  if (ua.includes('android')) return 'Android';
  if (ua.includes('iphone') || ua.includes('ipad')) return 'iOS';
  return 'Unknown';
}

/**
 * Get user's timezone
 */
function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

/**
 * Track user analytics
 * This should be called on page load or user actions
 */
export async function trackUserAnalytics(userId: string, additionalData?: Partial<AnalyticsData>): Promise<void> {
  try {
    const userAgent = navigator.userAgent;
    const deviceType = detectDeviceType(userAgent);
    const browser = detectBrowser(userAgent);
    const os = detectOS(userAgent);
    const timezone = getUserTimezone();
    const referrer = document.referrer || '';
    const landingPage = window.location.pathname;

    // Get IP address and location via Edge Function or external service
    // For now, we'll store what we can get client-side
    // IP address should be obtained server-side for accuracy

    const analyticsData: AnalyticsData = {
      user_agent: userAgent,
      device_type: deviceType,
      browser,
      os,
      timezone,
      referrer: referrer || null,
      landing_page: landingPage,
      ...additionalData,
    };

    // Upsert analytics data
    // First, try to get existing record
    const { data: existing } = await supabase
      .from('user_analytics')
      .select('id, page_views')
      .eq('user_id', userId)
      .single();

    const currentPageViews = existing?.page_views || 0;

    const { error } = await supabase
      .from('user_analytics')
      .upsert({
        user_id: userId,
        ...analyticsData,
        last_activity: new Date().toISOString(),
        page_views: currentPageViews + 1,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      });

    if (error) {
      console.error('Error tracking analytics:', error);
    }
  } catch (error) {
    console.error('Error in trackUserAnalytics:', error);
  }
}

/**
 * Track page view
 */
export async function trackPageView(userId: string, page: string): Promise<void> {
  try {
    // Get current page views
    const { data: existing } = await supabase
      .from('user_analytics')
      .select('page_views')
      .eq('user_id', userId)
      .single();

    const currentPageViews = existing?.page_views || 0;

    const { error } = await supabase
      .from('user_analytics')
      .update({
        page_views: currentPageViews + 1,
        last_activity: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId);

    if (error) {
      console.error('Error tracking page view:', error);
    }
  } catch (error) {
    console.error('Error in trackPageView:', error);
  }
}

/**
 * Get user's IP address (requires server-side call)
 * This should be called from an Edge Function for accuracy
 */
export async function getUserIPAddress(): Promise<string | null> {
  try {
    // Call Edge Function to get IP address
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) return null;

    const response = await fetch(`${supabaseUrl}/functions/v1/get-user-ip`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
    });

    if (response.ok) {
      const data = await response.json();
      return data.ip_address || null;
    }
  } catch (error) {
    console.error('Error getting IP address:', error);
  }
  
  return null;
}

