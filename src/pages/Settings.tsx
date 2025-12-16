import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/hooks/useAuth';
import { usePayment } from '@/hooks/usePayment';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Navigate, useNavigate } from 'react-router-dom';
import { NotificationsSection } from '@/components/settings/NotificationsSection';
import { LogOut, FileText, Shield, CreditCard, Calendar, XCircle, CheckCircle2, AlertCircle, ArrowUpDown, Settings2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useState, useEffect } from 'react';
import { SUBSCRIPTION_TIERS } from '@/lib/cycle-utils';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export default function Settings() {
  const { user, profile, signOut, loading } = useAuth();
  const { cancelSubscription, updateSubscription, createCustomerPortalSession, loading: paymentLoading } = usePayment();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [termsOpen, setTermsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [immediateCancel, setImmediateCancel] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Load payment history
  useEffect(() => {
    if (user) {
      loadPaymentHistory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadPaymentHistory = async () => {
    setLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setPaymentHistory(data || []);
    } catch (error) {
      console.error('Error loading payment history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleCancelSubscription = async (immediate: boolean) => {
    try {
      await cancelSubscription(immediate);
      setCancelDialogOpen(false);
    } catch (error) {
      // Error handled in hook
    }
  };

  if (loading) return <div className="min-h-screen bg-background" />;
  if (!user) return <Navigate to="/auth" replace />;

  const currentTier = profile?.subscription_tier || 'free';
  const tierInfo = SUBSCRIPTION_TIERS[currentTier as keyof typeof SUBSCRIPTION_TIERS];
  const isPaidTier = currentTier !== 'free';
  const isOneTime = tierInfo?.isOneTime;

  return (
    <AppLayout>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">⚙️ Settings</h1>

        <NotificationsSection />

        <Card className="glass">
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Manage your account and subscription</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="font-medium">{user.email}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Subscription</p>
              <div className="space-y-1">
                <p className="font-medium">{tierInfo?.name} Plan</p>
                <p className="text-sm text-muted-foreground">
                  {tierInfo?.description} • ${tierInfo?.price}
                  {isOneTime ? ' one-time' : '/month'}
                </p>
                {profile?.subscription_status && (
                  <div className="flex items-center gap-2 text-sm">
                    {profile.subscription_status === 'active' && (
                      <span className="flex items-center gap-1 text-green-600">
                        <CheckCircle2 className="h-3 w-3" />
                        Active
                      </span>
                    )}
                    {profile.subscription_status === 'past_due' && (
                      <span className="flex items-center gap-1 text-yellow-600">
                        <AlertCircle className="h-3 w-3" />
                        Past Due
                      </span>
                    )}
                    {profile.subscription_status === 'canceled' && (
                      <span className="flex items-center gap-1 text-red-600">
                        <XCircle className="h-3 w-3" />
                        Canceled
                      </span>
                    )}
                  </div>
                )}
                {profile?.subscription_current_period_end && !isOneTime && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Renews: {format(new Date(profile.subscription_current_period_end), 'MMM d, yyyy')}
                  </p>
                )}
                {profile?.subscription_cancel_at_period_end && (
                  <p className="text-xs text-yellow-600">
                    Will cancel at period end
                  </p>
                )}
              </div>
            </div>
            {isPaidTier && !isOneTime && (
              <div className="pt-2 border-t space-y-2">
                {currentTier === 'premium_10' && (
                  <Button 
                    variant="default" 
                    onClick={async () => {
                      try {
                        await updateSubscription('premium_100');
                      } catch (error) {
                        // Error handled in hook
                      }
                    }}
                    className="w-full"
                    disabled={paymentLoading}
                  >
                    <ArrowUpDown className="h-4 w-4 mr-2" />
                    Upgrade to Plus
                  </Button>
                )}
                {currentTier === 'premium_100' && (
                  <Button 
                    variant="outline" 
                    onClick={async () => {
                      try {
                        await updateSubscription('premium_10');
                      } catch (error) {
                        // Error handled in hook
                      }
                    }}
                    className="w-full"
                    disabled={paymentLoading}
                  >
                    <ArrowUpDown className="h-4 w-4 mr-2" />
                    Downgrade to Standard
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  onClick={() => createCustomerPortalSession()}
                  className="w-full"
                  disabled={paymentLoading}
                >
                  <Settings2 className="h-4 w-4 mr-2" />
                  Manage Payment Methods
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setCancelDialogOpen(true)}
                  className="w-full"
                  disabled={paymentLoading}
                >
                  Cancel Subscription
                </Button>
              </div>
            )}
            {!isPaidTier && (
              <div className="pt-2 border-t">
                <Button 
                  variant="default" 
                  onClick={() => navigate('/dashboard')}
                  className="w-full"
                >
                  Upgrade Plan
                </Button>
              </div>
            )}
            <div className="pt-4 border-t">
              <Button 
                variant="destructive" 
                onClick={signOut}
                className="gap-2 w-full"
                aria-label="Sign out of your account"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Payment History */}
        {isPaidTier && (
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment History
              </CardTitle>
              <CardDescription>View your past payments and receipts</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingHistory ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : paymentHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No payment history found</p>
              ) : (
                <div className="space-y-3">
                  {paymentHistory.map((payment) => (
                    <div key={payment.id} className="p-3 border rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">
                            {SUBSCRIPTION_TIERS[payment.subscription_tier as keyof typeof SUBSCRIPTION_TIERS]?.name || payment.subscription_tier}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(payment.created_at), 'MMM d, yyyy')}
                          </p>
                          {payment.receipt_number && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Receipt: {payment.receipt_number}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">
                            ${payment.amount.toFixed(2)} {payment.currency?.toUpperCase()}
                          </p>
                          <div className="flex items-center justify-end gap-1 mt-1">
                            {payment.status === 'completed' && (
                              <span className="text-xs text-green-600 flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                Paid
                              </span>
                            )}
                            {payment.status === 'failed' && (
                              <span className="text-xs text-red-600 flex items-center gap-1">
                                <XCircle className="h-3 w-3" />
                                Failed
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card className="glass">
          <CardHeader><CardTitle>Legal</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">Terms and Conditions</p>
              <Button 
                variant="outline" 
                onClick={() => setTermsOpen(true)}
                className="w-full justify-start gap-2"
              >
                <FileText className="h-4 w-4" />
                View Terms and Conditions
              </Button>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">Privacy Policy</p>
              <Button 
                variant="outline" 
                onClick={() => setPrivacyOpen(true)}
                className="w-full justify-start gap-2"
              >
                <Shield className="h-4 w-4" />
                View Privacy Policy
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Terms and Conditions Dialog */}
        <Dialog open={termsOpen} onOpenChange={setTermsOpen}>
          <DialogContent className="glass max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Terms and Conditions</DialogTitle>
              <DialogDescription>Last updated: {new Date().toLocaleDateString()}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 text-sm">
              <section>
                <h3 className="font-semibold mb-2">1. Acceptance of Terms</h3>
                <p className="text-muted-foreground">
                  By downloading, accessing, or using this application ("App"), you acknowledge that you have read, understood, and agreed to 
                  this disclaimer and all associated terms and conditions. If you do not agree to abide by these terms, please do not use this service.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">2. Disclaimer</h3>
                <p className="text-muted-foreground">
                  This application ("App") is provided for educational and informational purposes only. The content made available through the App 
                  is intended to support general learning and awareness and does not constitute professional, legal, medical, financial, or other 
                  specialized advice. Users should not rely on the App as a substitute for independent research or professional consultation.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">3. Use License</h3>
                <p className="text-muted-foreground">
                  Permission is granted to temporarily use this application for personal, non-commercial transitory viewing only. 
                  This is the grant of a license, not a transfer of title, and under this license you may not:
                </p>
                <ul className="list-disc list-inside text-muted-foreground ml-4 space-y-1">
                  <li>Modify or copy the materials</li>
                  <li>Use the materials for any commercial purpose or for any public display</li>
                  <li>Attempt to reverse engineer any software contained in the application</li>
                  <li>Remove any copyright or other proprietary notations from the materials</li>
                </ul>
              </section>

              <section>
                <h3 className="font-semibold mb-2">4. User Account</h3>
                <p className="text-muted-foreground">
                  You are responsible for maintaining the confidentiality of your account and password. You agree to accept responsibility 
                  for all activities that occur under your account. You must notify us immediately of any unauthorized use of your account.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">5. No Guarantees</h3>
                <p className="text-muted-foreground">
                  While we strive to ensure that the information provided in the App is accurate and up to date, we make no representations or 
                  warranties, express or implied, regarding the accuracy, completeness, reliability, suitability, or availability of the App 
                  or its content. Use of the App is entirely at the user's own risk.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">6. Free and Paid Access</h3>
                <p className="text-muted-foreground">
                  The App may be offered with free access for a single user and paid access for multiple users, subscriptions, or outright purchase. 
                  Subscription fees are charged in advance on a monthly or one-time basis. All fees are non-refundable except as required by law. 
                  You may cancel your subscription at any time, but you will not receive a refund for any fees already paid. Payment does not 
                  guarantee uninterrupted access, continued availability, or ongoing support for the App.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">7. Data Sharing and Third Parties</h3>
                <p className="text-muted-foreground">
                  By using this service, you acknowledge and agree that we may share your personal information and usage data with third-party 
                  service providers, business partners, and affiliates for the following purposes:
                </p>
                <ul className="list-disc list-inside text-muted-foreground ml-4 space-y-1">
                  <li>Service delivery and operation (including payment processing, hosting, and analytics)</li>
                  <li>Marketing and advertising purposes</li>
                  <li>Business analytics and improvement of services</li>
                  <li>Compliance with legal obligations</li>
                  <li>Business transfers in the event of merger, acquisition, or sale of assets</li>
                </ul>
                <p className="text-muted-foreground mt-2">
                  Third parties may include but are not limited to: payment processors, cloud service providers, analytics platforms, 
                  marketing partners, and data analytics companies. We require these third parties to maintain appropriate security measures 
                  and use your data only for the purposes specified.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">8. Limitation of Liability</h3>
                <p className="text-muted-foreground">
                  To the fullest extent permitted by law, the developers, owners, and operators of the App shall not be liable for any direct, 
                  indirect, incidental, consequential, or special damages arising out of or in connection with the use of, or inability to use, 
                  the App, including but not limited to loss of data, loss of profits, or personal or business decisions made based on the App's content. 
                  In no event shall the application or its suppliers be liable for any damages (including, without limitation, damages for loss 
                  of data or profit, or due to business interruption) arising out of the use or inability to use the materials on this application.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">9. Discontinuation of Service</h3>
                <p className="text-muted-foreground">
                  We reserve the right, at our sole discretion, to modify, suspend, or discontinue the App, any of its features, or its 
                  availability at any time, for any reason, with or without notice. By purchasing or using the App, you acknowledge and agree 
                  that no refunds, compensation, or liability shall be owed if the App is discontinued, deemed no longer viable, or no longer 
                  supported, regardless of whether access was free, paid, or purchased outright, except where required by applicable law.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">10. Modifications</h3>
                <p className="text-muted-foreground">
                  We reserve the right to revise these terms at any time without notice. By using this application you are agreeing to be bound 
                  by the then current version of these Terms and Conditions.
                </p>
              </section>
            </div>
          </DialogContent>
        </Dialog>

        {/* Cancel Subscription Dialog */}
        <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
          <DialogContent className="glass">
            <DialogHeader>
              <DialogTitle>Cancel Subscription</DialogTitle>
              <DialogDescription>
                Choose how you'd like to cancel your subscription
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="p-4 border rounded-lg">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="radio"
                    checked={!immediateCancel}
                    onChange={() => setImmediateCancel(false)}
                    className="mt-1"
                  />
                  <div>
                    <p className="font-medium">Cancel at period end (Recommended)</p>
                    <p className="text-sm text-muted-foreground">
                      Continue using premium features until {profile?.subscription_current_period_end 
                        ? format(new Date(profile.subscription_current_period_end), 'MMM d, yyyy')
                        : 'the end of your billing period'}. No refunds.
                    </p>
                  </div>
                </label>
              </div>
              <div className="p-4 border rounded-lg">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="radio"
                    checked={immediateCancel}
                    onChange={() => setImmediateCancel(true)}
                    className="mt-1"
                  />
                  <div>
                    <p className="font-medium">Cancel immediately</p>
                    <p className="text-sm text-muted-foreground">
                      Cancel now and lose access immediately. No refunds.
                    </p>
                  </div>
                </label>
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setCancelDialogOpen(false)}
                  className="flex-1"
                >
                  Keep Subscription
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleCancelSubscription(immediateCancel)}
                  disabled={paymentLoading}
                  className="flex-1"
                >
                  {paymentLoading ? 'Canceling...' : 'Confirm Cancellation'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Privacy Policy Dialog */}
        <Dialog open={privacyOpen} onOpenChange={setPrivacyOpen}>
          <DialogContent className="glass max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Privacy Policy</DialogTitle>
              <DialogDescription>Last updated: {new Date().toLocaleDateString()}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 text-sm">
              <section>
                <h3 className="font-semibold mb-2">1. Information We Collect</h3>
                <p className="text-muted-foreground mb-2">We collect information that you provide directly to us, including:</p>
                <ul className="list-disc list-inside text-muted-foreground ml-4 space-y-1">
                  <li>Account information (email address, subscription details)</li>
                  <li>Personal data you enter (tracked persons, cycle information, notes)</li>
                  <li>Payment information (processed through third-party payment processors)</li>
                  <li>Usage data and analytics (page views, login frequency, device information)</li>
                  <li>Location data (IP address, country, city, timezone)</li>
                </ul>
              </section>

              <section>
                <h3 className="font-semibold mb-2">2. How We Use Your Information</h3>
                <p className="text-muted-foreground">
                  We use the information we collect to provide, maintain, and improve our services, process payments, send you communications, 
                  and personalize your experience. We also use this information for analytics, marketing, and business purposes.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">3. Information Sharing and Disclosure</h3>
                <p className="text-muted-foreground mb-2">
                  We share your personal information with third parties in the following circumstances:
                </p>
                <ul className="list-disc list-inside text-muted-foreground ml-4 space-y-1">
                  <li><strong>Service Providers:</strong> We share data with third-party vendors who perform services on our behalf, including 
                  payment processing, data hosting, analytics, customer support, and email delivery services.</li>
                  <li><strong>Business Partners:</strong> We may share information with business partners for joint marketing efforts, 
                  product development, and business analytics.</li>
                  <li><strong>Advertising Partners:</strong> We may share anonymized or aggregated data with advertising partners to deliver 
                  targeted advertisements and measure campaign effectiveness.</li>
                  <li><strong>Legal Requirements:</strong> We may disclose information if required by law, court order, or government regulation.</li>
                  <li><strong>Business Transfers:</strong> In the event of a merger, acquisition, or sale of assets, your information may be 
                  transferred to the acquiring entity.</li>
                  <li><strong>With Your Consent:</strong> We may share information with other parties when you have given us explicit consent to do so.</li>
                </ul>
              </section>

              <section>
                <h3 className="font-semibold mb-2">4. Third-Party Services</h3>
                <p className="text-muted-foreground">
                  Our service integrates with third-party services including payment processors (Stripe), cloud hosting providers (Supabase), 
                  and analytics platforms. These third parties have their own privacy policies governing the collection and use of your information. 
                  We encourage you to review their privacy policies.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">5. Data Security</h3>
                <p className="text-muted-foreground">
                  We implement appropriate technical and organizational measures to protect your personal information. However, no method of 
                  transmission over the Internet or electronic storage is 100% secure. While we strive to use commercially acceptable means to 
                  protect your information, we cannot guarantee absolute security.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">6. Data Retention</h3>
                <p className="text-muted-foreground">
                  We retain your personal information for as long as necessary to provide our services, comply with legal obligations, resolve 
                  disputes, and enforce our agreements. When you delete your account, we will delete or anonymize your personal information, 
                  except where we are required to retain it for legal purposes.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">7. Your Rights</h3>
                <p className="text-muted-foreground mb-2">Depending on your location, you may have certain rights regarding your personal information:</p>
                <ul className="list-disc list-inside text-muted-foreground ml-4 space-y-1">
                  <li>Access: Request a copy of the personal information we hold about you</li>
                  <li>Correction: Request correction of inaccurate or incomplete information</li>
                  <li>Deletion: Request deletion of your personal information</li>
                  <li>Portability: Request transfer of your data to another service</li>
                  <li>Opt-out: Opt-out of certain data sharing practices, including marketing communications</li>
                </ul>
                <p className="text-muted-foreground mt-2">
                  To exercise these rights, please contact us using the information provided in the Contact section.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">8. International Data Transfers</h3>
                <p className="text-muted-foreground">
                  Your information may be transferred to and processed in countries other than your country of residence. These countries may have 
                  data protection laws that differ from those in your country. By using our service, you consent to the transfer of your information 
                  to these countries.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">9. Children's Privacy</h3>
                <p className="text-muted-foreground">
                  Our service is not intended for children under the age of 13. We do not knowingly collect personal information from children 
                  under 13. If you are a parent or guardian and believe your child has provided us with personal information, please contact us.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">10. Changes to This Privacy Policy</h3>
                <p className="text-muted-foreground">
                  We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this 
                  page and updating the "Last updated" date. You are advised to review this Privacy Policy periodically for any changes.
                </p>
              </section>

              <section>
                <h3 className="font-semibold mb-2">11. Contact Us</h3>
                <p className="text-muted-foreground">
                  If you have any questions about this Privacy Policy or our data practices, please contact us through the application's 
                  support channels or at the email address associated with your account.
                </p>
              </section>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
