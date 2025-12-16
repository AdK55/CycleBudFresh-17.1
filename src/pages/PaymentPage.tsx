import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { usePayment } from '@/hooks/usePayment';
import { SUBSCRIPTION_TIERS, SubscriptionTier } from '@/lib/cycle-utils';
import { Navigate } from 'react-router-dom';
import { ArrowLeft, Lock, Check, Loader2, CreditCard, Shield, Smartphone, Wallet } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { TestModeBanner } from '@/components/payment/TestModeBanner';
import { detectPlatform, isStripeAllowed } from '@/lib/platform-detection';
import { MobilePaymentBlock } from '@/components/payment/MobilePaymentBlock';

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { createCheckoutSession, verifyCheckoutSession, loading: paymentLoading } = usePayment();
  const [selectedTier, setSelectedTier] = useState<SubscriptionTier | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const tier = searchParams.get('tier') as SubscriptionTier;
    console.log('PaymentPage: tier from URL:', tier);
    if (tier && (tier === 'premium_10' || tier === 'premium_30' || tier === 'forever')) {
      console.log('PaymentPage: Setting selected tier to:', tier);
      setSelectedTier(tier);
    } else if (!tier) {
      // No tier specified - allow user to select from available plans
      // Don't redirect, just leave selectedTier as null so we show plan selection
      console.log('PaymentPage: No tier specified, showing plan selection');
    } else {
      console.warn('PaymentPage: Invalid tier parameter:', tier);
      // Still allow them to see the page and select a plan
    }
  }, [searchParams]);

  // Handle payment return from Stripe
  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    const canceled = searchParams.get('canceled');
    const tier = searchParams.get('tier') as SubscriptionTier;
    
    if (canceled === 'true') {
      setError('Payment was canceled. You can try again when ready.');
      // Clear the canceled param but keep tier if available
      if (tier && (tier === 'premium_10' || tier === 'premium_30' || tier === 'forever')) {
        setSelectedTier(tier);
        navigate(`/payment?tier=${tier}`, { replace: true });
      } else {
        // Clear canceled param but stay on payment page
        navigate('/payment', { replace: true });
      }
      return;
    }
    
    if (sessionId && tier && (tier === 'premium_10' || tier === 'premium_30' || tier === 'forever')) {
      setSelectedTier(tier); // Set tier from URL for verification
      verifyCheckoutSession(sessionId)
        .then(() => {
          setSuccess(true);
          setTimeout(() => {
            navigate('/dashboard');
          }, 2000);
        })
        .catch((err: any) => {
          const errorMessage = err.message || 'Failed to verify payment. Please contact support if you were charged.';
          setError(errorMessage);
          // Store session ID for retry
          sessionStorage.setItem('pending_verification', JSON.stringify({ sessionId, tier }));
        });
    }
  }, [searchParams, navigate, verifyCheckoutSession]);

  const handleCheckout = async () => {
    if (!selectedTier) return;
    
    setError(null);
    await createCheckoutSession(selectedTier);
  };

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

  // Platform compliance check - Block Stripe on mobile native apps/WebViews
  // This is CRITICAL for App Store and Play Store policy compliance
  const platform = detectPlatform();
  const stripeAllowed = isStripeAllowed();

  // If on iOS or Android native app/WebView, show mobile payment block
  // Stripe is only allowed on web browsers (desktop or mobile browsers)
  if (!stripeAllowed && (platform === 'ios' || platform === 'android')) {
    return (
      <AppLayout>
        <MobilePaymentBlock platform={platform} />
      </AppLayout>
    );
  }

  // If no tier selected and not loading, show plan selection
  // Don't redirect - allow user to choose a plan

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

  // If no tier selected, show plan selection
  if (!selectedTier) {
    const availableTiers: SubscriptionTier[] = ['premium_10', 'premium_30', 'forever'];
    
    return (
      <AppLayout>
        <div className="min-h-screen p-6">
          <div className="max-w-5xl mx-auto">
            <TestModeBanner />
            
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard')}
              className="mb-6"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>

            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold mb-2">Choose Your Plan</h1>
              <p className="text-muted-foreground">Select a subscription plan to continue</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-8">
              {availableTiers.map((tier) => {
                const tierInfo = SUBSCRIPTION_TIERS[tier];
                return (
                  <Card key={tier} className="glass hover:border-primary transition-all">
                    <CardHeader>
                      <CardTitle>{tierInfo.name}</CardTitle>
                      <CardDescription>{tierInfo.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="text-center">
                        <span className="text-4xl font-bold">${tierInfo.price}</span>
                        {!tierInfo.isOneTime && <span className="text-muted-foreground">/mo</span>}
                        {tierInfo.isOneTime && <span className="text-sm text-muted-foreground block mt-1">one-time</span>}
                      </div>
                      <Button
                        onClick={() => {
                          setSelectedTier(tier);
                          navigate(`/payment?tier=${tier}`, { replace: true });
                        }}
                        className="w-full"
                        variant={tier === 'premium_30' ? 'default' : 'outline'}
                      >
                        Select {tierInfo.name}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  const tierInfo = SUBSCRIPTION_TIERS[selectedTier];

  return (
    <AppLayout>
      <div className="min-h-screen p-6">
        <div className="max-w-4xl mx-auto">
          <TestModeBanner />
          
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
                    <span className="text-2xl font-bold">
                      ${tierInfo.price}
                      {!tierInfo.isOneTime && <span className="text-sm font-normal">/mo</span>}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{tierInfo.description}</p>
                  {tierInfo.isOneTime && (
                    <p className="text-xs text-muted-foreground italic">One-time payment • Own it forever</p>
                  )}
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>${tierInfo.price}{tierInfo.isOneTime ? '' : '/month'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tax</span>
                    <span>Included</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between font-semibold">
                    <span>Total</span>
                    <span>${tierInfo.price}{tierInfo.isOneTime ? ' one-time' : '/month'}</span>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground">
                    {tierInfo.isOneTime 
                      ? '• One-time payment • Lifetime access • No recurring charges'
                      : '• Billed monthly • Cancel anytime • No setup fees'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Payment Method */}
            <Card className="glass">
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
                <CardDescription>Secure payment via Stripe</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Payment Info */}
                <div className="p-4 rounded-lg border bg-muted/50">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-8 w-8 flex items-center justify-center bg-blue-600 rounded">
                      <CreditCard className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="font-medium">Secure Payment</p>
                      <p className="text-sm text-muted-foreground">
                        Multiple payment methods available on checkout
                      </p>
                    </div>
                  </div>
                  
                  {/* Available Payment Methods */}
                  <div className="grid grid-cols-2 gap-3 mt-4 mb-4">
                    <div className="flex items-center gap-2 text-sm">
                      <CreditCard className="h-4 w-4 text-muted-foreground" />
                      <span>Credit & Debit Cards</span>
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
                      <span>Stripe Link</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm pt-4 border-t">
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      <span>Secure and encrypted</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      <span>PCI DSS compliant</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      <span>Cancel anytime</span>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 space-y-2">
                    <p className="text-sm text-destructive">{error}</p>
                    {searchParams.get('session_id') && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          const sessionId = searchParams.get('session_id');
                          const tier = searchParams.get('tier') as SubscriptionTier;
                          if (sessionId && tier) {
                            setError(null);
                            try {
                              await verifyCheckoutSession(sessionId);
                              setSuccess(true);
                              setTimeout(() => {
                                navigate('/dashboard');
                              }, 2000);
                            } catch (err: any) {
                              setError(err.message || 'Retry failed. Please contact support.');
                            }
                          }
                        }}
                        className="w-full"
                      >
                        Retry Verification
                      </Button>
                    )}
                  </div>
                )}

                <Button 
                  onClick={handleCheckout}
                  disabled={paymentLoading || !!error}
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
                  You'll be redirected to Stripe Checkout where you can pay with Google Pay, Apple Pay, credit cards, and more.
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
                <Shield className="h-4 w-4" />
                <span>Secure Payment</span>
              </div>
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                <span>PCI DSS Compliant</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Powered by Stripe • Supports Google Pay, Apple Pay, Credit Cards, and more • Industry-leading security
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
