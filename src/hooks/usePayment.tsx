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
   * This creates a payment intent server-side and redirects to payment page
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

      // Create payment intent server-side
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Create payment intent in database
      const { data: paymentIntent, error: intentError } = await supabase
        .from('payment_intents')
        .insert({
          user_id: user.id,
          subscription_tier: tier,
          amount: price,
          currency: 'USD',
          status: 'pending',
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
        })
        .select()
        .single();

      if (intentError || !paymentIntent) {
        throw new Error(`Failed to create payment intent: ${intentError?.message || 'Unknown error'}`);
      }

      // Store payment intent ID for verification
      sessionStorage.setItem('payment_intent_id', paymentIntent.id);
      
      // Check if PayPal Client ID is configured
      const paypalConfig = getPayPalConfig();
      
      if (paypalConfig) {
        // Use PayPal SDK - redirect to payment page which will show PayPal buttons
        // The PaymentPage component will handle PayPal SDK integration
        window.location.href = `/payment?tier=${tier}&intent=${paymentIntent.id}`;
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
   * Verify PayPal payment after redirect using server-side verification
   * This calls the Edge Function which verifies with PayPal API
   */
  const verifyPayPalPayment = async (orderId: string, payerId?: string) => {
    setLoading(true);
    
    try {
      const session = await supabase.auth.getSession();
      
      if (!session.data.session) {
        throw new Error('Not authenticated');
      }

      // Get payment intent ID from sessionStorage
      const paymentIntentId = sessionStorage.getItem('payment_intent_id');

      if (!orderId) {
        throw new Error('Missing payment order ID');
      }

      // Call Edge Function for server-side verification
      const { data: { session: authSession } } = await supabase.auth.getSession();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const functionUrl = `${supabaseUrl}/functions/v1/verify-paypal-payment`;

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authSession?.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          orderId,
          paymentIntentId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to verify payment');
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Payment verification failed');
      }

      // Refresh user profile to get updated subscription
      await refreshProfile();
      
      // Clear stored data
      sessionStorage.removeItem('payment_intent_id');
      sessionStorage.removeItem('pending_tier');
      sessionStorage.removeItem('pending_user_id');
      
      // Show success message with tier info
      const tierInfo = SUBSCRIPTION_TIERS[result.subscription_tier as SubscriptionTier];
      toast({
        title: 'Subscription Activated!',
        description: `Your ${tierInfo.name} plan has been successfully activated. You can now track up to ${tierInfo.limit} people.${result.receipt_number ? ` Receipt: ${result.receipt_number}` : ''}`,
      });
      
      setLoading(false);
      return { success: true, tier: result.subscription_tier, receipt_number: result.receipt_number };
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
   * Now uses server-side verification with extended timeout (24 hours)
   */
  const manualVerifyPayment = async (orderId?: string) => {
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
      const paymentIntentId = sessionStorage.getItem('payment_intent_id');

      if (!paymentIntentId && !orderId) {
        throw new Error('No pending payment found. Please complete the payment process again.');
      }

      // If orderId provided, verify directly
      if (orderId) {
        return await verifyPayPalPayment(orderId);
      }

      // Otherwise, check payment intent expiration (24 hours)
      if (paymentIntentId) {
        const { data: paymentIntent, error: intentError } = await supabase
          .from('payment_intents')
          .select('*')
          .eq('id', paymentIntentId)
          .eq('user_id', user.id)
          .single();

        if (intentError || !paymentIntent) {
          throw new Error('Payment intent not found. Please start a new payment.');
        }

        // Check if expired (24 hours)
        const expiresAt = new Date(paymentIntent.expires_at);
        const now = new Date();
        
        if (now > expiresAt) {
          throw new Error('Payment verification expired. Please start a new payment.');
        }

        // Check if already completed
        if (paymentIntent.status === 'completed') {
          await refreshProfile();
          toast({
            title: 'Payment Already Verified',
            description: 'This payment has already been processed.',
          });
          setLoading(false);
          return { success: true, tier: paymentIntent.subscription_tier };
        }

        // If payment intent has PayPal order ID, verify it
        if (paymentIntent.paypal_order_id) {
          return await verifyPayPalPayment(paymentIntent.paypal_order_id, paymentIntent.paypal_payer_id || undefined);
        }
      }

      throw new Error('Unable to verify payment. Please provide PayPal order ID or start a new payment.');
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

