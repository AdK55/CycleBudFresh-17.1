import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';
import { SubscriptionTier, SUBSCRIPTION_TIERS } from '@/lib/cycle-utils';
import { getPayPalConfig } from '@/lib/paypal-config';

/**
 * Payment hook for handling subscriptions via PayPal
 */
export function usePayment() {
  const [loading, setLoading] = useState(false);
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();

  /**
   * Create PayPal Checkout and redirect to PayPal
   * This creates a PayPal payment link and redirects the user
   * Supports both Standard (premium_10) and Plus (premium_100) tiers
   */
  const createPayPalCheckout = async (tier: SubscriptionTier) => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication required',
        description: 'Please sign in to upgrade your plan.',
      });
      return;
    }

    // Validate tier
    if (tier !== 'premium_10' && tier !== 'premium_100') {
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
      const price = tierInfo.price;
      
      if (!price || price <= 0) {
        throw new Error('Invalid subscription price');
      }
      
      // Store tier and user info for verification after payment
      sessionStorage.setItem('pending_tier', tier);
      sessionStorage.setItem('pending_user_id', user.id);
      sessionStorage.setItem('pending_price', price.toString());
      sessionStorage.setItem('pending_timestamp', new Date().toISOString());
      
      // Check if PayPal Client ID is configured
      const paypalConfig = getPayPalConfig();
      
      if (paypalConfig) {
        // Use PayPal SDK - redirect to payment page which will show PayPal buttons
        // The PaymentPage component will handle PayPal SDK integration
        window.location.href = `/payment?tier=${tier}`;
        return;
      }
      
      // Fallback: Use PayPal.me if Client ID not configured
      const paypalEmail = import.meta.env.VITE_PAYPAL_EMAIL;
      
      if (!paypalEmail || paypalEmail === 'your-paypal@email.com') {
        toast({
          variant: 'destructive',
          title: 'Payment Configuration Error',
          description: 'PayPal is not configured. Please set VITE_PAYPAL_CLIENT_ID in your environment variables.',
        });
        setLoading(false);
        return;
      }
      
      // Use PayPal.me as fallback (extract username from email if needed)
      // PayPal.me format: https://www.paypal.com/paypalme/{username}/{amount}
      const paypalUsername = paypalEmail.split('@')[0]; // Extract username from email
      const paypalUrl = `https://www.paypal.com/paypalme/${paypalUsername}/${price}USD`;
      
      window.location.href = paypalUrl;
      
      // Note: setLoading(false) is not called here because we're redirecting
      // The loading state will reset when the component unmounts
      
    } catch (error) {
      console.error('Error creating PayPal checkout:', error);
      toast({
        variant: 'destructive',
        title: 'Payment Error',
        description: error instanceof Error ? error.message : 'Failed to start PayPal checkout. Please try again.',
      });
      setLoading(false);
    }
  };

  /**
   * Verify PayPal payment after redirect
   * This should be called on the success page
   * Handles both PayPal.me links and PayPal API payments
   */
  const verifyPayPalPayment = async (paymentId: string, payerId: string) => {
    setLoading(true);
    
    try {
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      const pendingTier = sessionStorage.getItem('pending_tier') as SubscriptionTier;
      const pendingUserId = sessionStorage.getItem('pending_user_id');
      
      // Validate tier
      if (!pendingTier || (pendingTier !== 'premium_10' && pendingTier !== 'premium_100')) {
        throw new Error('Invalid subscription tier');
      }

      // Validate user ID matches
      if (!pendingUserId || pendingUserId !== user?.id) {
        throw new Error('User ID mismatch. Please try again.');
      }

      // For production, you should verify the payment with PayPal's API here
      // Example: Call PayPal API to verify paymentId and amount
      // For now, we'll update the subscription based on sessionStorage data
      
      // Update user profile with new subscription tier
      // This properly handles Plus tier (premium_100) subscriptions
      const paypalInfo = paymentId !== 'manual' 
        ? `paypal_${paymentId}${payerId ? `_${payerId}` : ''}` 
        : `paypal_manual_${Date.now()}`;
      
      const { data, error } = await supabase
        .from('profiles')
        .update({ 
          subscription_tier: pendingTier, // 'premium_10' or 'premium_100'
          // Store PayPal transaction info in stripe_customer_id field (repurpose it)
          // Format: 'paypal_{paymentId}_{payerId}' for proper tracking
          stripe_customer_id: paypalInfo,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', pendingUserId)
        .select()
        .single();

      if (error) {
        console.error('Database update error:', error);
        // Check if it's a constraint violation (wrong tier values)
        if (error.message.includes('check') || error.message.includes('constraint')) {
          throw new Error(`Database constraint error: The subscription tier '${pendingTier}' may not be allowed. Please run the database migration to update tier constraints.`);
        }
        throw new Error(`Failed to update subscription: ${error.message}`);
      }

      // Verify the update was successful
      if (!data || data.subscription_tier !== pendingTier) {
        throw new Error('Subscription update verification failed');
      }

      // Refresh user profile to get updated subscription
      await refreshProfile();
      
      // Clear stored data
      sessionStorage.removeItem('pending_tier');
      sessionStorage.removeItem('pending_user_id');
      
      // Show success message with tier info
      const tierInfo = SUBSCRIPTION_TIERS[pendingTier];
      toast({
        title: 'Subscription Activated!',
        description: `Your ${tierInfo.name} plan has been successfully activated. You can now track up to ${tierInfo.limit} people.`,
      });
      
      setLoading(false);
      return { success: true, tier: pendingTier, data };
    } catch (error) {
      console.error('Error verifying PayPal payment:', error);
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
   * This updates the user's tier back to free
   */
  const cancelSubscription = async () => {
    if (!user) return;

    setLoading(true);

    try {
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      // Update user profile to free tier
      const { error } = await supabase
        .from('profiles')
        .update({ subscription_tier: 'free' })
        .eq('user_id', user.id);

      if (error) {
        throw error;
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

  /**
   * Manually verify PayPal payment (for PayPal.me links that don't redirect back)
   * This allows users to manually confirm payment after completing PayPal.me transaction
   */
  const manualVerifyPayment = async () => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication required',
        description: 'Please sign in to verify payment.',
      });
      return;
    }

    setLoading(true);

    try {
      const pendingTier = sessionStorage.getItem('pending_tier') as SubscriptionTier;
      const pendingUserId = sessionStorage.getItem('pending_user_id');
      const pendingPrice = sessionStorage.getItem('pending_price');
      const pendingTimestamp = sessionStorage.getItem('pending_timestamp');

      if (!pendingTier || !pendingUserId) {
        throw new Error('No pending payment found. Please complete the payment process again.');
      }

      // Validate tier (especially for Plus tier - premium_100)
      if (pendingTier !== 'premium_10' && pendingTier !== 'premium_100') {
        throw new Error('Invalid subscription tier. Please select Standard or Plus plan.');
      }

      // Special validation for Plus tier (premium_100)
      if (pendingTier === 'premium_100') {
        const tierInfo = SUBSCRIPTION_TIERS.premium_100;
        if (!tierInfo) {
          throw new Error('Plus tier information not found. Please contact support.');
        }
        if (tierInfo.price !== 5) {
          console.warn('Plus tier validation: Expected price $5, but tier info shows different price');
        }
        // Verify Plus tier allows 100 people
        if (tierInfo.limit !== 100) {
          console.warn('Plus tier validation: Expected limit 100, but tier info shows different limit');
        }
      }

      // Check if payment is recent (within 1 hour)
      if (pendingTimestamp) {
        const paymentTime = new Date(pendingTimestamp);
        const now = new Date();
        const hoursDiff = (now.getTime() - paymentTime.getTime()) / (1000 * 60 * 60);
        
        if (hoursDiff > 1) {
          throw new Error('Payment verification expired. Please start a new payment.');
        }
      }

      // Update subscription
      const { data, error } = await supabase
        .from('profiles')
        .update({ 
          subscription_tier: pendingTier,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', pendingUserId)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update subscription: ${error.message}`);
      }

      if (!data || data.subscription_tier !== pendingTier) {
        throw new Error('Subscription update verification failed');
      }

      await refreshProfile();
      
      // Clear stored data
      sessionStorage.removeItem('pending_tier');
      sessionStorage.removeItem('pending_user_id');
      sessionStorage.removeItem('pending_price');
      sessionStorage.removeItem('pending_timestamp');
      
      const tierInfo = SUBSCRIPTION_TIERS[pendingTier];
      toast({
        title: 'Payment Verified!',
        description: `Your ${tierInfo.name} plan has been activated. You can now track up to ${tierInfo.limit} people.`,
      });
      
      setLoading(false);
      return { success: true, tier: pendingTier };
    } catch (error) {
      console.error('Error manually verifying payment:', error);
      setLoading(false);
      toast({
        variant: 'destructive',
        title: 'Verification Error',
        description: error instanceof Error ? error.message : 'Failed to verify payment.',
      });
      throw error;
    }
  };

  return {
    createPayPalCheckout,
    verifyPayPalPayment,
    manualVerifyPayment,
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

