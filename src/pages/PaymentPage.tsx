import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { usePayment } from '@/hooks/usePayment';
import { SUBSCRIPTION_TIERS, SubscriptionTier } from '@/lib/cycle-utils';
import { Navigate } from 'react-router-dom';
import { ArrowLeft, Lock, Check, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { loadPayPalSDK, getPayPalConfig } from '@/lib/paypal-config';

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { verifyPayPalPayment, manualVerifyPayment, createPayPalCheckout, loading: paymentLoading } = usePayment();
  const [selectedTier, setSelectedTier] = useState<SubscriptionTier | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showManualVerify, setShowManualVerify] = useState(false);
  const [paypalButtonsReady, setPaypalButtonsReady] = useState(false);
  const paypalButtonContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tier = searchParams.get('tier') as SubscriptionTier;
    if (tier && (tier === 'premium_10' || tier === 'premium_100')) {
      setSelectedTier(tier);
    } else {
      navigate('/dashboard');
    }
  }, [searchParams, navigate]);

  // Load PayPal SDK and create buttons
  useEffect(() => {
    if (!selectedTier || !paypalButtonContainerRef.current) return;

    const initializePayPal = async () => {
      try {
        const config = getPayPalConfig();
        if (!config) {
          // PayPal SDK not available, will use fallback button
          return;
        }

        await loadPayPalSDK();
        
        if (!window.paypal || !paypalButtonContainerRef.current) return;

        const tierInfo = SUBSCRIPTION_TIERS[selectedTier];
        const returnUrl = `${window.location.origin}/payment?payment=success&tier=${selectedTier}`;
        const cancelUrl = `${window.location.origin}/payment?payment=canceled&tier=${selectedTier}`;

        // Clear any existing buttons
        paypalButtonContainerRef.current.innerHTML = '';

        window.paypal.Buttons({
          style: {
            layout: 'vertical',
            color: 'blue',
            shape: 'rect',
            label: 'paypal'
          },
          createOrder: async (data: any, actions: any) => {
            return actions.order.create({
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
          },
          onApprove: async (data: any, actions: any) => {
            try {
              const order = await actions.order.capture();
              
              // Verify payment and update subscription
              const paymentId = order.id;
              const payerId = order.payer?.payer_id || '';
              
              await verifyPayPalPayment(paymentId, payerId);
              setSuccess(true);
              setTimeout(() => {
                navigate('/dashboard');
              }, 2000);
            } catch (err: any) {
              setError(err.message || 'Failed to process payment');
            }
          },
          onError: (err: any) => {
            setError(err.message || 'PayPal checkout error occurred');
          },
          onCancel: () => {
            setError('Payment was canceled. You can try again when ready.');
          }
        }).render(paypalButtonContainerRef.current);

        setPaypalButtonsReady(true);
      } catch (err: any) {
        console.error('Error initializing PayPal:', err);
        // Fallback to manual button if SDK fails
      }
    };

    initializePayPal();
  }, [selectedTier, navigate, verifyPayPalPayment]);

  useEffect(() => {
    // Check for successful payment return from PayPal
    const paymentStatus = searchParams.get('payment');
    const paymentId = searchParams.get('paymentId') || searchParams.get('tx');
    const payerId = searchParams.get('PayerID') || searchParams.get('payer_id');
    const tier = searchParams.get('tier') as SubscriptionTier;
    
    if (paymentStatus === 'success' && tier && (tier === 'premium_10' || tier === 'premium_100')) {
      // Verify PayPal payment and update subscription
      if (paymentId) {
        verifyPayPalPayment(paymentId, payerId || '')
          .then(() => {
            setSuccess(true);
            setTimeout(() => {
              navigate('/dashboard');
            }, 2000);
          })
          .catch((err: any) => {
            setError(err.message || 'Failed to verify payment. Please contact support if you were charged.');
          });
      } else {
        // For PayPal.me links, check if we have pending payment in sessionStorage
        const pendingTier = sessionStorage.getItem('pending_tier');
        if (pendingTier === tier) {
          setShowManualVerify(true);
        } else {
          setError('No pending payment found. Please complete the payment process.');
        }
      }
    } else if (paymentStatus === 'canceled') {
      setError('Payment was canceled. You can try again when ready.');
      // Clear the canceled param
      if (selectedTier) {
        navigate(`/payment?tier=${selectedTier}`, { replace: true });
      }
    }
  }, [searchParams, navigate, selectedTier, verifyPayPalPayment]);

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

            {/* PayPal Payment */}
            <Card className="glass">
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
                <CardDescription>Pay securely with PayPal</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 rounded-lg border bg-muted/50">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-8 w-8 flex items-center justify-center bg-blue-600 rounded">
                      <span className="text-white font-bold text-xs">PP</span>
                    </div>
                    <div>
                      <p className="font-medium">PayPal Payment</p>
                      <p className="text-sm text-muted-foreground">
                        You'll be redirected to PayPal's secure checkout
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      <span>Pay with your PayPal account or credit card</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      <span>Secure and encrypted</span>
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

                {/* Manual verification option for PayPal.me links */}
                {showManualVerify && (
                  <div className="p-4 rounded-lg border bg-primary/5 border-primary/20">
                    <p className="text-sm font-medium mb-2">Payment Completed?</p>
                    <p className="text-xs text-muted-foreground mb-3">
                      If you've completed payment via PayPal.me, click below to verify and activate your subscription.
                    </p>
                    <Button
                      onClick={async () => {
                        setError(null);
                        try {
                          await manualVerifyPayment();
                          setSuccess(true);
                          setTimeout(() => {
                            navigate('/dashboard');
                          }, 2000);
                        } catch (err: any) {
                          setError(err.message || 'Failed to verify payment');
                        }
                      }}
                      disabled={paymentLoading}
                      variant="outline"
                      className="w-full"
                      size="sm"
                    >
                      {paymentLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        'Verify Payment'
                      )}
                    </Button>
                  </div>
                )}

                {/* PayPal SDK Buttons Container */}
                {paypalButtonsReady ? (
                  <div ref={paypalButtonContainerRef} className="w-full" />
                ) : (
                  <Button
                    onClick={async () => {
                      if (!selectedTier) return;
                      setError(null);
                      try {
                        await createPayPalCheckout(selectedTier);
                        // If PayPal SDK not available, show manual verify option
                        setTimeout(() => {
                          setShowManualVerify(true);
                        }, 1000);
                      } catch (err: any) {
                        setError(err.message || 'Failed to start PayPal checkout');
                      }
                    }}
                    disabled={paymentLoading}
                    className="w-full"
                    size="lg"
                  >
                    {paymentLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <div className="h-4 w-4 mr-2 flex items-center justify-center bg-blue-600 rounded">
                          <span className="text-white text-xs font-bold">PP</span>
                        </div>
                        Continue to PayPal Checkout
                      </>
                    )}
                  </Button>
                )}
                <p className="text-xs text-center text-muted-foreground">
                  <Lock className="h-3 w-3 inline mr-1" />
                  Your payment is secure and encrypted
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Security & Trust Badges */}
          <div className="mt-6 text-center space-y-2">
            <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                <span>SSL Encrypted</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4" />
                <span>Secure Payment</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Powered by PayPal • Your payment information is secure and never stored on our servers
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

