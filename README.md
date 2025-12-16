# CycleBud

A comprehensive web application for tracking and understanding menstrual cycles, designed to help users support the women in their lives with cycle awareness and insights.

## About

CycleBud is a modern, user-friendly application that provides:

- **Cycle Tracking**: Track multiple people's menstrual cycles with personalized cycle overviews
- **Hormone Insights**: Visualize hormone levels (Estrogen and Progesterone) throughout the cycle
- **Daily Insights**: Get personalized information based on the current cycle day
- **Educational Resources**: Learn about cycles, hormones, life stages, and how to provide support
- **Subscription Plans**: Flexible pricing with Free, Standard ($1/mo), and Plus ($5/mo) tiers

## Features

- 🔄 **Cycle Overview**: Visual representation of the menstrual cycle with phase indicators
- 📊 **Hormone Charts**: Detailed hormone level tracking with phase-based color coding
- 📅 **Last Period Tracking**: Editable date tracking with confirmation and revert functionality
- 👥 **Multi-Person Support**: Track multiple people (based on subscription tier)
- 🎯 **Personalized Front Page**: Set a default person to view on the front page
- 💳 **Secure Payments**: Integrated Stripe payment processing for subscriptions
- 📚 **Educational Content**: Comprehensive guides on cycles, hormones, and support strategies

## Technology Stack

This project is built with:

- **Vite** - Fast build tool and development server
- **TypeScript** - Type-safe JavaScript
- **React** - UI library
- **React Router** - Client-side routing
- **shadcn-ui** - High-quality component library
- **Tailwind CSS** - Utility-first CSS framework
- **Recharts** - Charting library for data visualization
- **Supabase** - Backend as a service (authentication, database, edge functions)
- **Stripe** - Payment processing
- **date-fns** - Date manipulation utilities

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn
- Git

### Installation

1. Clone the repository:
```sh
git clone <YOUR_GIT_URL>
cd cyclebud
```

2. Install dependencies:
```sh
npm install
```

3. Set up environment variables:
Create a `.env` file in the root directory with:
```
# Required - Supabase Configuration
VITE_SUPABASE_URL=https://tzejojjfpfnarmkfbimt.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR6ZWpvampmcGZuYXJta2ZiaW10Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU4MjkyOTksImV4cCI6MjA4MTQwNTI5OX0.14ha8yzda7bQlzjoqER1an7EBE1hAGd6R8Z1iAWuMhM

# Required - Stripe Configuration (for payment features)
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_51SefhhQj0QtYmcVfs71Rp2GmkZHRaxRoJn1sEErEu0h9CudkXVhE2ILSxVKfIp40ert3g862FJjBGS3CkAn1T2i800YhfEasNG

# Optional - Monitoring & Analytics
VITE_SENTRY_DSN=your_sentry_dsn
VITE_PLAUSIBLE_DOMAIN=yourdomain.com
# OR
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

**⚠️ Important**: 
- The `.env` file is in `.gitignore` to protect your keys
- Server-side secrets (Stripe secret key, webhook secret) must be set in Supabase Dashboard
- See `PAYMENT_SETUP_COMPLETE.md` for complete payment system setup instructions
- See `MONITORING_SETUP.md` for detailed monitoring configuration

4. Start the development server:
```sh
npm run dev
```

The application will be available at `http://localhost:5173`

## Project Structure

```
src/
├── components/        # Reusable UI components
│   ├── dashboard/    # Dashboard-specific components
│   ├── layout/        # Layout components (sidebar, etc.)
│   └── ui/           # shadcn-ui components
├── hooks/            # Custom React hooks
├── integrations/    # Third-party integrations (Supabase)
├── lib/             # Utility functions
├── pages/           # Page components
│   ├── education/   # Educational content pages
│   └── ...
└── types/           # TypeScript type definitions
```

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Code Editing

You can edit this code using:

- **Your preferred IDE** (VS Code, WebStorm, etc.)
- **GitHub Codespaces** - Edit directly in the browser
- **GitHub Web Editor** - Edit files directly on GitHub

## Deployment

### Build for Production

```sh
npm run build
```

The built files will be in the `dist/` directory.

### Deploy Options

- **Vercel**: Connect your GitHub repository for automatic deployments
- **Netlify**: Deploy with continuous integration
- **Supabase Hosting**: Deploy directly from Supabase
- **Any static hosting service**: Upload the `dist/` folder

## Payment Integration

The application includes Stripe payment integration for subscription management.

### Current Configuration

- **Supabase Project**: `tzejojjfpfnarmkfbimt`
- **Stripe Mode**: Live (production keys configured)
- **Payment Methods**: Credit Cards, Apple Pay, Google Pay, Stripe Link

### Setup Required

**Client-Side**: ✅ Configured (see `.env` file above)

**Server-Side**: ⚠️ Action Required
1. Set Supabase Secrets (Stripe secret key, webhook secret, price IDs)
2. Deploy Edge Functions
3. Configure Stripe Webhook
4. Create Stripe Products and Prices

**See `PAYMENT_SETUP_COMPLETE.md` for detailed setup instructions.**

### Supabase Edge Functions

Payment processing uses Supabase Edge Functions:
- `create-checkout-session` - Creates Stripe checkout sessions
- `verify-checkout-session` - Verifies completed payments
- `stripe-webhook` - Handles Stripe webhook events
- `cancel-subscription` - Manages subscription cancellations

See `supabase/functions/README.md` for deployment instructions.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is private and proprietary.

## Support

For issues, questions, or feature requests, please open an issue in the repository.
