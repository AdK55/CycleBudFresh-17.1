import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { usePayment } from '@/hooks/usePayment';
import { SUBSCRIPTION_TIERS, SubscriptionTier } from '@/lib/cycle-utils';
import { Navigate } from 'react-router-dom';
import { ArrowLeft, Lock, Check, Loader2, CreditCard, Smartphone, Wallet } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { loadPayPalSDK, getPayPalConfig } from '@/lib/paypal-config';
import { supabase } from '@/integrations/supabase/client';

export default function PaymentPageNew() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { verifyPayPalPayment, manualVerifyPayment, loading: paymentLoading } = usePayment();
  const [selectedTier, setSelectedTier] = useState<SubscriptionTier | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [paypalButtonsReady, setPaypalButtonsReady] = useState(false);
  const [availablePaymentMethods, setAvailablePaymentMethods] = useState<string[]>([]);
  const paypalButtonContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tier = searchParams.get('tier') as SubscriptionTier;
    if (tier && (tier === 'premium_10' || tier === 'premium_100')) {
      setSelectedTier(tier);
    } else {
      navigate('/dashboard');
    }
  }, [searchParams, navigate]);

  // Load PayPal SDK and create buttons with all payment methods
  useEffect(() => {
    if (!selectedTier || !paypalButtonContainerRef.current) return;

    const initializePayPal = async () => {
      try {
        const config = getPayPalConfig();
        if (!config) {
          setError('PayPal is not configured. Please set VITE_PAYPAL_CLIENT_ID in your environment variables.');
          console.error('PayPal config not found. Check VITE_PAYPAL_CLIENT_ID in .env file');
          return;
        }

        console.log('Loading PayPal SDK with config:', { clientId: config.clientId.substring(0, 20) + '...', environment: config.environment });

        // Payment intent should already be created by createPayPalCheckout
        // If not, create it here as fallback
        const existingIntentId = sessionStorage.getItem('payment_intent_id');
        if (!existingIntentId && user) {
          const { data: paymentIntent, error: intentError } = await supabase
            .from('payment_intents')
            .insert({
              user_id: user.id,
              subscription_tier: selectedTier,
              amount: SUBSCRIPTION_TIERS[selectedTier].price,
              currency: 'USD',
              status: 'pending',
              expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
            })
            .select()
            .single();

          if (!intentError && paymentIntent) {
            sessionStorage.setItem('payment_intent_id', paymentIntent.id);
          }
        }

        await loadPayPalSDK();
        
        if (!window.paypal) {
          setError('Failed to load PayPal SDK. Please check your internet connection and try again.');
          console.error('PayPal SDK not loaded');
          return;
        }

        if (!paypalButtonContainerRef.current) {
          return; // Component unmounted
        }

        const tierInfo = SUBSCRIPTION_TIERS[selectedTier];
        const returnUrl = `${window.location.origin}/payment?payment=success&tier=${selectedTier}`;
        const cancelUrl = `${window.location.origin}/payment?payment=canceled&tier=${selectedTier}`;

        // Clear any existing buttons
        paypalButtonContainerRef.current.innerHTML = '';

        console.log('Creating PayPal buttons for tier:', selectedTier, 'Price:', tierInfo.price);

        // Create PayPal buttons with all payment methods enabled
        // PayPal SDK automatically shows Google Pay, Apple Pay, credit cards, etc. based on availability
        window.paypal.Buttons({
          style: {
            layout: 'vertical',
            color: 'blue',
            shape: 'rect',
            label: 'paypal',
            tagline: false
          },
          // PayPal SDK automatically detects and shows available payment methods
          createOrder: async (data: any, actions: any) => {
            console.log('Creating PayPal order for:', tierInfo.name, tierInfo.price);
            try {
              const order = await actions.order.create({
                purchase_units: [{
                  amount: {
                    value: tierInfo.price.toString(),
                    currency_code: 'USD'
                  },
                  description: `${tierInfo.name} Plan - ${tierInfo.description}`
                }],
                application_context: {
                  brand_name: 'Cycle Companion',
                  landing_page: 'BILLING',
                  user_action: 'PAY_NOW',
                  return_url: returnUrl,
                  cancel_url: cancelUrl
                }
              });
              console.log('PayPal order created:', order.id);
              return order.id;
            } catch (err: any) {
              console.error('Error creating PayPal order:', err);
              setError(err.message || 'Failed to create payment order');
              throw err;
            }
          },
          onApprove: async (data: any, actions: any) => {
            console.log('PayPal payment approved:', data);
            try {
              // Capture the payment
              const order = await actions.order.capture();
              console.log('PayPal order captured:', order);
              
              // Extract payment information
              const orderId = order.id || data.orderID;
              
              // Update payment intent with order ID
              const paymentIntentId = sessionStorage.getItem('payment_intent_id');
              if (paymentIntentId && user) {
                const { error: updateError } = await supabase
                  .from('payment_intents')
                  .update({
                    paypal_order_id: orderId,
                    paypal_payer_id: order.payer?.payer_id || order.payer?.payer_info?.payer_id || '',
                  })
                  .eq('id', paymentIntentId);
                
                if (updateError) {
                  console.error('Failed to update payment intent:', updateError);
                }
              }
              
              console.log('Verifying payment:', { orderId, tier: selectedTier });
              
              // Verify payment server-side and update subscription
              await verifyPayPalPayment(orderId);
              
              setSuccess(true);
              setTimeout(() => {
                navigate('/dashboard');
              }, 2000);
            } catch (err: any) {
              console.error('Error processing payment:', err);
              setError(err.message || 'Failed to process payment. Please contact support if you were charged.');
            }
          },
          onError: (err: any) => {
            console.error('PayPal error:', err);
            setError(err.message || 'PayPal checkout error occurred. Please try again.');
          },
          onCancel: () => {
            console.log('PayPal payment canceled');
            setError('Payment was canceled. You can try again when ready.');
          }
        }).render(paypalButtonContainerRef.current).catch((err: any) => {
          console.error('Error rendering PayPal buttons:', err);
          setError('Failed to load payment buttons. Please refresh the page.');
        });

        setPaypalButtonsReady(true);
        console.log('PayPal buttons rendered successfully');
      } catch (err: any) {
        console.error('Error initializing PayPal:', err);
        setError(err.message || 'Failed to initialize payment system. Please check your PayPal configuration.');
      }
    };

    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      initializePayPal();
    }, 100);

    return () => clearTimeout(timer);
  }, [selectedTier, navigate, verifyPayPalPayment, user]);

  // Handle payment return from PayPal
  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    const paymentId = searchParams.get('paymentId') || searchParams.get('tx');
    const payerId = searchParams.get('PayerID') || searchParams.get('payer_id');
    const tier = searchParams.get('tier') as SubscriptionTier;
    
    if (paymentStatus === 'success' && tier && (tier === 'premium_10' || tier === 'premium_100')) {
      // Use orderId (token) or paymentId for verification
      const orderId = searchParams.get('token') || paymentId;
      if (orderId) {
        verifyPayPalPayment(orderId)
          .then(() => {
            setSuccess(true);
            setTimeout(() => {
              navigate('/dashboard');
            }, 2000);
          })
          .catch((err: any) => {
            setError(err.message || 'Failed to verify payment. Please contact support if you were charged.');
          });
      }
    } else if (paymentStatus === 'canceled') {
      setError('Payment was canceled. You can try again when ready.');
    }
  }, [searchParams, navigate, verifyPayPalPayment]);

  if (authLoading) {
    return (
      <AppLayout>
        <div className="flex min-h-screen items-center justify-center">
          <Skeleton className="h-96 w-full max-w-2xl" />
        </div>
      </AppLayout>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!selectedTier) {
    return <Navigate to="/dashboard" replace />;
  }

  if (success) {
    return (
      <AppLayout>
        <div className="flex min-h-screen items-center justify-center p-6">
          <Card className="glass max-w-md w-full">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
                  <Check className="h-8 w-8 text-green-500" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold mb-2">Payment Successful!</h2>
                  <p className="text-muted-foreground">
                    Your subscription has been activated. Redirecting...
                  </p>
                </div>
                <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const tierInfo = SUBSCRIPTION_TIERS[selectedTier];

  return (
    <AppLayout>
      <div className="min-h-screen p-6">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Order Summary */}
            <Card className="glass">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
                <CardDescription>Review your subscription details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{tierInfo.name} Plan</span>
                    <span className="text-2xl font-bold">${tierInfo.price}/mo</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{tierInfo.description}</p>
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>${tierInfo.price}/month</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tax</span>
                    <span>Included</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between font-semibold">
                    <span>Total</span>
                    <span>${tierInfo.price}/month</span>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground">
                    • Billed monthly • Cancel anytime • No setup fees
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Payment Methods */}
            <Card className="glass">
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
                <CardDescription>Choose your preferred payment method</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Payment Methods Info */}
                <div className="p-4 rounded-lg border bg-muted/50">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-8 w-8 flex items-center justify-center bg-blue-600 rounded">
                      <span className="text-white font-bold text-xs">PP</span>
                    </div>
                    <div>
                      <p className="font-medium">Secure Payment</p>
                      <p className="text-sm text-muted-foreground">
                        All payment methods processed securely through PayPal
                      </p>
                    </div>
                  </div>
                  
                  {/* Available Payment Methods */}
                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="flex items-center gap-2 text-sm">
                      <CreditCard className="h-4 w-4 text-muted-foreground" />
                      <span>Credit Cards</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Smartphone className="h-4 w-4 text-muted-foreground" />
                      <span>Apple Pay</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Smartphone className="h-4 w-4 text-muted-foreground" />
                      <span>Google Pay</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Wallet className="h-4 w-4 text-muted-foreground" />
                      <span>PayPal</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm mt-4">
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      <span>Secure and encrypted</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      <span>Multiple payment options</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      <span>Cancel anytime</span>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                    <p className="text-sm text-destructive">{error}</p>
                  </div>
                )}

                {/* PayPal SDK Buttons Container - Includes Google Pay, Apple Pay, etc. */}
                {paypalButtonsReady ? (
                  <div className="space-y-4">
                    <div ref={paypalButtonContainerRef} className="w-full" />
                    <p className="text-xs text-center text-muted-foreground">
                      PayPal will show available payment methods including Google Pay, Apple Pay, credit cards, and more based on your location and device.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Skeleton className="h-12 w-full" />
                    <p className="text-xs text-center text-muted-foreground">
                      Loading payment options...
                    </p>
                  </div>
                )}

                <p className="text-xs text-center text-muted-foreground">
                  <Lock className="h-3 w-3 inline mr-1" />
                  Your payment is secure and encrypted. All payment methods are processed through PayPal.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Security & Trust Badges */}
          <div className="mt-6 text-center space-y-2">
            <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground flex-wrap">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                <span>SSL Encrypted</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4" />
                <span>Secure Payment</span>
              </div>
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                <span>Multiple Payment Methods</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Powered by PayPal • Supports Google Pay, Apple Pay, Credit Cards, and more
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

