import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';
import { SubscriptionTier, SUBSCRIPTION_TIERS } from '@/lib/cycle-utils';
import { retryWithBackoff, isRetryableError } from '@/lib/retry-utils';

/**
 * Payment hook for handling subscriptions via Stripe
 */
export function usePayment() {
  const [loading, setLoading] = useState(false);
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();

  /**
   * Create Stripe Checkout Session and redirect to Stripe
   * This creates a checkout session server-side and redirects to Stripe Checkout
   * Supports both Standard (premium_10) and Plus (premium_100) tiers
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

    // Validate tier
    if (tier !== 'premium_10' && tier !== 'premium_100' && tier !== 'forever') {
      toast({
        variant: 'destructive',
        title: 'Invalid subscription tier',
        description: 'Please select a valid subscription plan.',
      });
      return;
    }

    setLoading(true);

    try {
      const tierInfo = SUBSCRIPTION_TIERS[tier];
      
      if (!tierInfo.price || tierInfo.price <= 0) {
        throw new Error('Invalid subscription price');
      }

      // Get auth session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Call Edge Function to create Stripe Checkout Session
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const functionUrl = `${supabaseUrl}/functions/v1/create-checkout-session`;

      const successUrl = `${window.location.origin}/payment?session_id={CHECKOUT_SESSION_ID}&tier=${tier}`;
      const cancelUrl = `${window.location.origin}/payment?canceled=true&tier=${tier}`;

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          tier,
          userId: user.id,
          successUrl,
          cancelUrl,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create checkout session');
      }

      const { url } = await response.json();

      if (!url) {
        throw new Error('No checkout URL returned');
      }

      // Redirect to Stripe Checkout
      window.location.href = url;
      
      // Note: setLoading(false) is not called here because we're redirecting
      // The loading state will reset when the component unmounts
      
    } catch (error) {
      console.error('Error creating checkout session:', error);
      toast({
        variant: 'destructive',
        title: 'Payment Error',
        description: error instanceof Error ? error.message : 'Failed to start checkout. Please try again.',
      });
      setLoading(false);
    }
  };

  /**
   * Verify Stripe checkout session after redirect
   * This calls the Edge Function which verifies with Stripe API
   */
  const verifyCheckoutSession = async (sessionId: string) => {
    setLoading(true);
    
    try {
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      if (!sessionId) {
        throw new Error('Missing checkout session ID');
      }

      // Call Edge Function for server-side verification
      const { data: { session: authSession } } = await supabase.auth.getSession();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const functionUrl = `${supabaseUrl}/functions/v1/verify-checkout-session?session_id=${sessionId}`;

      // Use retry logic for verification (may fail due to network issues)
      const response = await retryWithBackoff(
        async () => {
          const res = await fetch(functionUrl, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${authSession?.access_token}`,
              'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            },
          });
          
          if (!res.ok) {
            const errorData = await res.json().catch(() => ({ error: 'Network error' }));
            const error = new Error(errorData.error || 'Failed to verify payment');
            // Only retry if it's a retryable error (network/server issues)
            if (isRetryableError(error) || res.status >= 500) {
              throw error;
            }
            // Non-retryable errors (like 400, 401) should fail immediately
            throw error;
          }
          
          return res;
        },
        {
          maxAttempts: 3,
          initialDelay: 1000,
        }
      );

      const result = await response.json();

      if (result.status !== 'complete') {
        throw new Error(result.message || 'Payment not completed');
      }

      // Refresh user profile to get updated subscription
      await refreshProfile();
      
      // Show success message with tier info
      const tierInfo = SUBSCRIPTION_TIERS[result.subscription_tier as SubscriptionTier];
      toast({
        title: 'Subscription Activated!',
        description: `Your ${tierInfo.name} plan has been successfully activated. You can now track up to ${tierInfo.limit} people.`,
      });
      
      setLoading(false);
      return { success: true, tier: result.subscription_tier };
    } catch (error) {
      console.error('Error verifying checkout session:', error);
      setLoading(false);
      toast({
        variant: 'destructive',
        title: 'Verification Error',
        description: error instanceof Error ? error.message : 'Failed to verify payment. Please contact support if you were charged.',
      });
      throw error;
    }
  };

  /**
   * Cancel subscription
   * This calls the cancel-subscription Edge Function
   * @param immediate - If true, cancel immediately. If false, cancel at period end (default)
   */
  const cancelSubscription = async (immediate: boolean = false) => {
    if (!user) return;

    setLoading(true);

    try {
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      // Call Edge Function to cancel subscription
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const functionUrl = `${supabaseUrl}/functions/v1/cancel-subscription`;

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          userId: user.id,
          immediate,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to cancel subscription');
      }

      const result = await response.json();
      await refreshProfile();
      
      toast({
        title: 'Subscription canceled',
        description: immediate 
          ? 'Your subscription has been canceled. Access has ended immediately.'
          : result.message || 'Your subscription will be canceled at the end of your billing period. You can continue using premium features until then.',
      });
    } catch (error) {
      console.error('Error canceling subscription:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to cancel subscription. Please try again.',
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Update subscription (upgrade/downgrade)
   * This calls the update-subscription Edge Function
   * @param newTier - The tier to change to (premium_10 or premium_100)
   */
  const updateSubscription = async (newTier: 'premium_10' | 'premium_100') => {
    if (!user) return;

    setLoading(true);

    try {
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      // Call Edge Function to update subscription
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const functionUrl = `${supabaseUrl}/functions/v1/update-subscription`;

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          userId: user.id,
          newTier,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update subscription');
      }

      const result = await response.json();
      await refreshProfile();
      
      const tierInfo = SUBSCRIPTION_TIERS[newTier];
      toast({
        title: 'Subscription Updated',
        description: `Your subscription has been changed to ${tierInfo.name}. ${result.proration_invoice ? 'A prorated invoice has been created.' : ''}`,
      });

      return result;
    } catch (error) {
      console.error('Error updating subscription:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update subscription. Please try again.',
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Create Customer Portal session for payment method management
   * This redirects users to Stripe Customer Portal
   */
  const createCustomerPortalSession = async (returnUrl?: string) => {
    if (!user) return;

    setLoading(true);

    try {
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      // Call Edge Function to create portal session
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const functionUrl = `${supabaseUrl}/functions/v1/create-customer-portal-session`;

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          userId: user.id,
          returnUrl: returnUrl || window.location.origin + '/settings',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create portal session');
      }

      const { url } = await response.json();
      
      if (!url) {
        throw new Error('No portal URL returned');
      }

      // Redirect to Stripe Customer Portal
      window.location.href = url;
    } catch (error) {
      console.error('Error creating portal session:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to open payment settings. Please try again.',
      });
      setLoading(false);
    }
  };

  return {
    createCheckoutSession,
    verifyCheckoutSession,
    cancelSubscription,
    updateSubscription,
    createCustomerPortalSession,
    loading,
  };
}
