# Cycle Companion

A comprehensive web application for tracking and understanding menstrual cycles, designed to help users support the women in their lives with cycle awareness and insights.

## About

Cycle Companion is a modern, user-friendly application that provides:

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
cd kindred-cycle-guide
```

2. Install dependencies:
```sh
npm install
```

3. Set up environment variables:
Create a `.env` file in the root directory with:
```
# Required
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_key

# Optional - Payment (required for subscription features)
VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_key

# Optional - Monitoring & Analytics
VITE_SENTRY_DSN=your_sentry_dsn
VITE_PLAUSIBLE_DOMAIN=yourdomain.com
# OR
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

See `MONITORING_SETUP.md` for detailed monitoring configuration.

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

The application includes Stripe payment integration for subscription management. See `PAYMENT_INTEGRATION.md` for detailed setup instructions.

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
