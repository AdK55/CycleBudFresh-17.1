import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Smartphone, AlertCircle, ExternalLink, CheckCircle2 } from 'lucide-react';
import type { Platform } from '@/lib/platform-detection';

interface MobilePaymentBlockProps {
  platform: Platform;
}

/**
 * MobilePaymentBlock Component
 * 
 * Displays a message to users on iOS/Android native apps or WebViews
 * explaining that in-app purchases must be made through Apple/Google stores.
 * 
 * This is required for App Store and Play Store policy compliance.
 */
export function MobilePaymentBlock({ platform }: MobilePaymentBlockProps) {
  const isIOS = platform === 'ios';
  const storeName = isIOS ? 'App Store' : 'Google Play';
  const policyName = isIOS ? 'Apple' : 'Google';
  const storeUrl = isIOS 
    ? 'https://apps.apple.com'
    : 'https://play.google.com';
  
  return (
    <div className="min-h-screen p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="glass border-yellow-500/30">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-lg bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="h-6 w-6 text-yellow-500" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-xl">In-App Purchase Required</CardTitle>
                <CardDescription className="mt-1">
                  {policyName} App Store policy requires in-app purchases for digital goods
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <p className="text-foreground leading-relaxed">
                To purchase a subscription, you must use <strong>{storeName} In-App Purchases</strong>.
                This is required by {policyName} App Store policies for all digital goods and subscriptions
                consumed within the app.
              </p>
              
              <div className="p-4 rounded-lg bg-muted/50 border space-y-3">
                <div className="flex items-start gap-3">
                  <Smartphone className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <div className="space-y-2 flex-1">
                    <p className="font-medium text-sm">What this means:</p>
                    <ul className="text-sm text-muted-foreground space-y-1.5">
                      <li className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span>Subscriptions must be purchased through the {storeName}</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span>Payments are processed securely by {policyName}</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span>You'll manage subscriptions in your {storeName} account settings</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span>
                          {isIOS 
                            ? 'Requires the native iOS app (not available in web browser)'
                            : 'Requires the native Android app (not available in web browser)'}
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                    Using a mobile browser?
                  </p>
                  <p className="text-sm text-blue-600/80 dark:text-blue-400/80">
                    If you're accessing this from a web browser on your phone (Safari, Chrome, etc.),
                    you can complete the purchase on a desktop computer or wait for the native mobile app
                    to be available.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-start gap-3">
                <ExternalLink className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <div className="space-y-2">
                  <p className="text-sm font-medium">About App Store Policies</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {policyName} requires that all digital goods and subscriptions consumed within apps
                    must be purchased through their respective payment systems ({storeName}).
                    This ensures secure transactions and protects both users and developers.
                  </p>
                  <a
                    href={storeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                  >
                    Learn more about {storeName} policies
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
