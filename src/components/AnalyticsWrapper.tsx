import { ReactNode } from 'react';
import { useAnalytics } from '@/hooks/useAnalytics';

/**
 * Wrapper component to enable automatic page view tracking
 * Wrap your routes with this component
 */
export function AnalyticsWrapper({ children }: { children: ReactNode }) {
  useAnalytics();
  return <>{children}</>;
}

