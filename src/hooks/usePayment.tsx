import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';
import { SubscriptionTier } from '@/lib/cycle-utils';
import { isStripeConfigured } from '@/lib/env';

/**
 * Payment hook for handling subscriptions
 * 
 * For Web Apps: Uses Stripe Checkout (industry standard)
 * For Mobile Apps: Should use native in-app purchases:
 *   - iOS: StoreKit 2 (Apple App Store)
 *   - Android: Google Play Billing Library
 */
export function usePayment() {
  const [loading, setLoading] = useState(false);
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();

  /**
   * Create Stripe Checkout session and redirect to payment
   * This follows Stripe's best practices for secure payment processing
   */
  const createCheckoutSession = async (tier: SubscriptionTier) => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication required',
        description: 'Please sign in to upgrade your plan.',
      });
      return;
    }

    if (!isStripeConfigured()) {
      toast({
        variant: 'destructive',
        title: 'Payment not configured',
        description: 'Stripe payment processing is not configured. Please contact support or configure VITE_STRIPE_PUBLISHABLE_KEY.',
      });
      return;
    }

    setLoading(true);

    try {
      // Get Supabase URL for Edge Functions
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      // Call Supabase Edge Function to create Stripe Checkout session
      // Replace 'create-checkout-session' with your actual Edge Function name
      const response = await fetch(`${supabaseUrl}/functions/v1/create-checkout-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.data.session.access_token}`,
        },
        body: JSON.stringify({
          tier,
          userId: user.id,
          successUrl: `${window.location.origin}/payment?payment=success&session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${window.location.origin}/payment?payment=canceled`,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Failed to create checkout session' }));
        throw new Error(error.message || 'Failed to create checkout session');
      }

      const { url, sessionId } = await response.json();

      if (!url) {
        throw new Error('No checkout URL returned');
      }

      // Store session ID for verification after redirect
      if (sessionId) {
        sessionStorage.setItem('stripe_session_id', sessionId);
      }

      // Redirect to Stripe Checkout
      window.location.href = url;
    } catch (error) {
      console.error('Error creating checkout session:', error);
      toast({
        variant: 'destructive',
        title: 'Payment error',
        description: error instanceof Error ? error.message : 'Failed to start checkout. Please try again.',
      });
      setLoading(false);
    }
  };

  /**
   * Verify checkout session after Stripe redirect
   * This should be called on the success page
   */
  const verifyCheckoutSession = async (sessionId: string) => {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      // Call Supabase Edge Function to verify checkout session
      // Replace 'verify-checkout-session' with your actual Edge Function name
      const response = await fetch(`${supabaseUrl}/functions/v1/verify-checkout-session?session_id=${sessionId}`, {
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to verify session');
      }

      const data = await response.json();
      
      // Update user profile with new subscription
      if (data.subscription_tier) {
        await refreshProfile();
        toast({
          title: 'Subscription activated!',
          description: 'Your subscription has been successfully activated.',
        });
      }

      // Clear stored session ID
      sessionStorage.removeItem('stripe_session_id');
      
      return data;
    } catch (error) {
      console.error('Error verifying checkout session:', error);
      toast({
        variant: 'destructive',
        title: 'Verification error',
        description: 'Failed to verify payment. Please contact support if you were charged.',
      });
      throw error;
    }
  };

  /**
   * Cancel subscription
   * This should cancel the Stripe subscription and update the user's tier
   */
  const cancelSubscription = async () => {
    if (!user) return;

    setLoading(true);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      // Call Supabase Edge Function to cancel subscription
      // Replace 'cancel-subscription' with your actual Edge Function name
      const response = await fetch(`${supabaseUrl}/functions/v1/cancel-subscription`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.data.session.access_token}`,
        },
        body: JSON.stringify({
          userId: user.id,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to cancel subscription');
      }

      await refreshProfile();
      
      toast({
        title: 'Subscription canceled',
        description: 'Your subscription has been canceled. You can continue using premium features until the end of your billing period.',
      });
    } catch (error) {
      console.error('Error canceling subscription:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to cancel subscription. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return {
    createCheckoutSession,
    verifyCheckoutSession,
    cancelSubscription,
    loading,
  };
}

/**
 * MOBILE APP PAYMENT INTEGRATION GUIDE
 * 
 * For iOS (Apple App Store):
 * - Use StoreKit 2 framework
 * - Implement App Store Server API for server-side validation
 * - Handle subscription status updates via App Store Server Notifications
 * - Follow Apple's In-App Purchase guidelines
 * 
 * For Android (Google Play):
 * - Use Google Play Billing Library 5.0+
 * - Implement server-side purchase verification
 * - Handle subscription status via Google Play Developer API
 * - Follow Google Play Billing best practices
 * 
 * Key considerations:
 * - App stores require 30% commission on subscriptions
 * - Must use native payment methods (cannot use Stripe in mobile apps)
 * - Need separate backend endpoints for app store purchase verification
 * - Implement receipt validation on your backend
 * - Handle subscription renewals and cancellations via app store APIs
 */

