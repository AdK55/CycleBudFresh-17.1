# Monitoring & Analytics Setup Guide

This guide explains how to set up error tracking, analytics, and monitoring for Cycle Companion.

## Overview

The application includes support for:
- **Sentry**: Error tracking and performance monitoring
- **Plausible Analytics**: Privacy-focused web analytics (recommended)
- **Google Analytics**: Alternative analytics solution
- **Uptime Monitoring**: External service configuration

---

## 1. Sentry Error Tracking

Sentry provides real-time error tracking, performance monitoring, and session replay.

### Setup Steps

1. **Create a Sentry Account**
   - Go to [sentry.io](https://sentry.io) and sign up
   - Create a new project (select React)
   - Copy your DSN (Data Source Name)

2. **Configure Environment Variable**
   ```bash
   # Add to your .env file or cloud provider
   VITE_SENTRY_DSN=https://your-key@sentry.io/your-project-id
   ```

3. **Features Enabled**
   - ✅ Automatic error capture
   - ✅ Performance monitoring (transaction tracing)
   - ✅ Session replay (10% of sessions, 100% of errors)
   - ✅ Source maps for better error context
   - ✅ User context (automatically includes user ID)

### Configuration

The Sentry configuration is in `src/lib/monitoring.ts`. You can adjust:
- `tracesSampleRate`: Percentage of transactions to trace (default: 100% in dev, adjust for production)
- `replaysSessionSampleRate`: Percentage of sessions to replay (default: 10%)
- `replaysOnErrorSampleRate`: Percentage of error sessions to replay (default: 100%)

### Production Recommendations

```typescript
// Adjust in src/lib/monitoring.ts for production
tracesSampleRate: 0.1, // 10% of transactions (reduces costs)
replaysSessionSampleRate: 0.1, // 10% of sessions
```

---

## 2. Plausible Analytics

Plausible is a privacy-focused, GDPR-compliant analytics solution.

### Setup Steps

1. **Sign Up for Plausible**
   - Go to [plausible.io](https://plausible.io)
   - Create an account and add your domain
   - Copy your domain name

2. **Configure Environment Variable**
   ```bash
   # Add to your .env file or cloud provider
   VITE_PLAUSIBLE_DOMAIN=yourdomain.com
   ```

3. **Features**
   - ✅ Privacy-friendly (no cookies, no personal data)
   - ✅ GDPR compliant
   - ✅ Automatic page view tracking
   - ✅ Custom event tracking

### Custom Events

Track custom events in your code:
```typescript
import { useEventTracking } from '@/hooks/useAnalytics';

const { track } = useEventTracking();

// Track button clicks
track('button_click', { button_name: 'subscribe' });

// Track conversions
track('subscription_started', { tier: 'premium_10' });
```

---

## 3. Google Analytics

Alternative analytics solution (use either Plausible or Google Analytics, not both).

### Setup Steps

1. **Create Google Analytics Account**
   - Go to [Google Analytics](https://analytics.google.com)
   - Create a new property
   - Get your Measurement ID (format: G-XXXXXXXXXX)

2. **Configure Environment Variable**
   ```bash
   # Add to your .env file or cloud provider
   VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
   ```

3. **Features**
   - ✅ Standard Google Analytics tracking
   - ✅ Automatic page view tracking
   - ✅ Custom event tracking

### Custom Events

```typescript
import { useEventTracking } from '@/hooks/useAnalytics';

const { track } = useEventTracking();

track('purchase', {
  transaction_id: '12345',
  value: 5.00,
  currency: 'USD'
});
```

---

## 4. Uptime Monitoring

Uptime monitoring is configured externally. Recommended services:

### UptimeRobot (Free Tier Available)

1. **Sign Up**: [uptimerobot.com](https://uptimerobot.com)
2. **Add Monitor**:
   - Type: HTTP(s)
   - URL: Your production URL
   - Interval: 5 minutes (free tier)
3. **Configure Alerts**: Email, SMS, or webhook notifications

### Pingdom

1. **Sign Up**: [pingdom.com](https://pingdom.com)
2. **Add Check**:
   - URL: Your production URL
   - Check interval: 1 minute
3. **Set Up Alerts**: Email, SMS, or integrations

### Recommended Checks

- **Main Application**: `https://yourdomain.com`
- **API Health**: `https://your-project.supabase.co/rest/v1/` (if applicable)
- **Payment Webhook**: Monitor Stripe webhook endpoint

---

## 5. Environment Variables Summary

### Required
```bash
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
VITE_STRIPE_PUBLISHABLE_KEY=...
```

### Optional (Monitoring)
```bash
# Error Tracking
VITE_SENTRY_DSN=https://your-key@sentry.io/your-project-id

# Analytics (choose one)
VITE_PLAUSIBLE_DOMAIN=yourdomain.com
# OR
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

---

## 6. Cloud Provider Configuration

### Vercel

1. Go to Project Settings → Environment Variables
2. Add all environment variables
3. Deploy to apply changes

### Netlify

1. Go to Site Settings → Environment Variables
2. Add all environment variables
3. Redeploy site

### Other Providers

Add environment variables in your provider's dashboard before deployment.

---

## 7. Testing

### Test Sentry

1. Add a test error button in development:
```typescript
<button onClick={() => {
  throw new Error('Test Sentry error');
}}>
  Test Sentry
</button>
```

2. Check your Sentry dashboard for the error

### Test Analytics

1. Navigate through your app
2. Check Plausible/Google Analytics dashboard
3. Verify page views are being tracked

---

## 8. Production Checklist

- [ ] Sentry DSN configured
- [ ] Analytics service configured (Plausible or Google Analytics)
- [ ] Uptime monitoring set up
- [ ] Error tracking tested
- [ ] Analytics verified
- [ ] Performance monitoring enabled
- [ ] Alerts configured

---

## 9. Cost Considerations

### Sentry
- **Free Tier**: 5,000 errors/month, 10,000 performance units/month
- **Paid**: Starts at $26/month for more capacity

### Plausible
- **Free Trial**: 30 days
- **Paid**: Starts at $9/month for 10,000 page views

### Google Analytics
- **Free**: Unlimited

### UptimeRobot
- **Free**: 50 monitors, 5-minute intervals
- **Paid**: Starts at $7/month for more features

---

## 10. Privacy & Compliance

### GDPR Compliance

- **Plausible**: ✅ Fully GDPR compliant, no cookies
- **Google Analytics**: ⚠️ Requires cookie consent banner
- **Sentry**: ✅ GDPR compliant, can be configured for data residency

### Data Retention

- Configure retention periods in each service's settings
- Recommended: 90 days for analytics, 30 days for error tracking

---

## Support

For issues or questions:
- Sentry: [docs.sentry.io](https://docs.sentry.io)
- Plausible: [docs.plausible.io](https://docs.plausible.io)
- Google Analytics: [support.google.com/analytics](https://support.google.com/analytics)

---

*Last Updated: December 2024*

