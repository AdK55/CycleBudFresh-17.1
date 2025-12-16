import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { isStripeTestMode } from '@/lib/stripe-config';

export function TestModeBanner() {
  const isTestMode = isStripeTestMode();

  if (!isTestMode) {
    return null;
  }

  return (
    <Alert variant="destructive" className="mb-4">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Test Mode Active</AlertTitle>
      <AlertDescription>
        Payments are currently in test mode. No real charges will be made. Use test card: 4242 4242 4242 4242
      </AlertDescription>
    </Alert>
  );
}

