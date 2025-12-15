import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { usePayment } from '@/hooks/usePayment';
import { SUBSCRIPTION_TIERS, SubscriptionTier } from '@/lib/cycle-utils';
import { isStripeConfigured } from '@/lib/env';
import { Navigate } from 'react-router-dom';
import { ArrowLeft, CreditCard, Lock, Check, AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { verifyCheckoutSession } = usePayment();
  const [selectedTier, setSelectedTier] = useState<SubscriptionTier | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'paypal' | 'apple' | 'google'>('card');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const { createCheckoutSession, loading: paymentLoading } = usePayment();

  useEffect(() => {
    const tier = searchParams.get('tier') as SubscriptionTier;
    if (tier && (tier === 'premium_10' || tier === 'premium_100')) {
      setSelectedTier(tier);
    } else {
      navigate('/dashboard');
    }
  }, [searchParams, navigate]);

  useEffect(() => {
    // Check for successful payment return
    const paymentStatus = searchParams.get('payment');
    const sessionId = searchParams.get('session_id');
    
    if (paymentStatus === 'success' && sessionId) {
      verifyCheckoutSession(sessionId).then(() => {
        setSuccess(true);
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      }).catch((err) => {
        setError(err.message);
      });
    } else if (paymentStatus === 'canceled') {
      setError('Payment was canceled. You can try again when ready.');
      // Clear the canceled param
      navigate('/payment?tier=' + selectedTier, { replace: true });
    }
  }, [searchParams, verifyCheckoutSession, navigate, selectedTier]);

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

  // Check if Stripe is configured
  const stripeConfigured = isStripeConfigured();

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

            {/* Payment Methods */}
            <Card className="glass">
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
                <CardDescription>Choose how you'd like to pay</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Payment Method Selection */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      paymentMethod === 'card'
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <CreditCard className="h-6 w-6 mx-auto mb-2" />
                    <p className="text-sm font-medium">Card</p>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => {
                      setError('PayPal integration coming soon');
                    }}
                    className="p-4 rounded-lg border-2 border-border hover:border-primary/50 opacity-50 cursor-not-allowed"
                    disabled
                  >
                    <div className="h-6 w-6 mx-auto mb-2 flex items-center justify-center">
                      <span className="text-xs font-bold">PayPal</span>
                    </div>
                    <p className="text-sm font-medium">PayPal</p>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => {
                      setError('Apple Pay integration coming soon');
                    }}
                    className="p-4 rounded-lg border-2 border-border hover:border-primary/50 opacity-50 cursor-not-allowed"
                    disabled
                  >
                    <div className="h-6 w-6 mx-auto mb-2 flex items-center justify-center">
                      <span className="text-xs font-bold">Apple</span>
                    </div>
                    <p className="text-sm font-medium">Apple Pay</p>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => {
                      setError('Google Pay integration coming soon');
                    }}
                    className="p-4 rounded-lg border-2 border-border hover:border-primary/50 opacity-50 cursor-not-allowed"
                    disabled
                  >
                    <div className="h-6 w-6 mx-auto mb-2 flex items-center justify-center">
                      <span className="text-xs font-bold">G Pay</span>
                    </div>
                    <p className="text-sm font-medium">Google Pay</p>
                  </button>
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Payment Processing */}
                {paymentMethod === 'card' && (
                  <div className="space-y-4">
                    {!stripeConfigured ? (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <p className="font-medium mb-1">Payment processing is not configured</p>
                          <p className="text-sm">
                            Stripe payment processing is not set up. Please configure{' '}
                            <code className="text-xs bg-muted px-1 py-0.5 rounded">VITE_STRIPE_PUBLISHABLE_KEY</code>{' '}
                            to enable payment functionality.
                          </p>
                          <p className="text-sm mt-2">
                            For now, you can use the application with the free tier (1 person).
                          </p>
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <>
                        <div className="p-4 rounded-lg border bg-muted/50">
                          <div className="flex items-center gap-3 mb-4">
                            <CreditCard className="h-5 w-5 text-primary" />
                            <div>
                              <p className="font-medium">Secure Card Payment</p>
                              <p className="text-sm text-muted-foreground">
                                You'll be redirected to Stripe's secure checkout
                              </p>
                            </div>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <Check className="h-4 w-4 text-green-500" />
                              <span>Accepts Visa, Mastercard, Amex, and more</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Check className="h-4 w-4 text-green-500" />
                              <span>PCI DSS compliant</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Check className="h-4 w-4 text-green-500" />
                              <span>256-bit SSL encryption</span>
                            </div>
                          </div>
                        </div>
                        <Button
                          onClick={async () => {
                            if (!selectedTier) return;
                            setError(null);
                            try {
                              await createCheckoutSession(selectedTier);
                            } catch (err: any) {
                              setError(err.message || 'Failed to start checkout');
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
                              <CreditCard className="h-4 w-4 mr-2" />
                              Continue to Secure Checkout
                            </>
                          )}
                        </Button>
                        <p className="text-xs text-center text-muted-foreground">
                          <Lock className="h-3 w-3 inline mr-1" />
                          Your payment is secure and encrypted
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* Alternative: Use Stripe Checkout for other methods */}
                {paymentMethod !== 'card' && (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      {paymentMethod === 'paypal' && 'PayPal integration is coming soon. Please use card payment for now.'}
                      {paymentMethod === 'apple' && 'Apple Pay integration is coming soon. Please use card payment for now.'}
                      {paymentMethod === 'google' && 'Google Pay integration is coming soon. Please use card payment for now.'}
                    </p>
                    <Button
                      onClick={() => setPaymentMethod('card')}
                      variant="outline"
                      className="w-full"
                    >
                      Use Card Payment Instead
                    </Button>
                  </div>
                )}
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
              Powered by Stripe • Your payment information is secure and never stored on our servers
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

