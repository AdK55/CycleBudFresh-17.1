import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { validateEnv } from "./lib/env";
import { initSentry, initPlausible, initGoogleAnalytics } from "./lib/monitoring";

// Validate environment variables before rendering
const validation = validateEnv();

if (!validation.valid) {
  // Display error in root element
  const rootElement = document.getElementById("root");
  if (rootElement) {
    rootElement.innerHTML = `
      <div style="
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
        font-family: system-ui, -apple-system, sans-serif;
        background: hsl(var(--background));
        color: hsl(var(--foreground));
      ">
        <div style="
          max-width: 600px;
          padding: 2rem;
          border-radius: 0.5rem;
          background: hsl(var(--card));
          border: 1px solid hsl(var(--border));
        ">
          <h1 style="font-size: 1.5rem; font-weight: bold; margin-bottom: 1rem; color: hsl(var(--destructive));">
            Configuration Error
          </h1>
          <p style="margin-bottom: 1.5rem; color: hsl(var(--muted-foreground));">
            The application is missing required environment variables. Please check your configuration.
          </p>
          <div style="
            background: hsl(var(--muted));
            padding: 1rem;
            border-radius: 0.25rem;
            margin-bottom: 1rem;
          ">
            <p style="font-weight: 600; margin-bottom: 0.5rem;">Missing Variables:</p>
            <ul style="list-style: disc; padding-left: 1.5rem; margin: 0;">
              ${validation.missing.map(v => `<li style="margin: 0.25rem 0;">${v}</li>`).join('')}
            </ul>
          </div>
          <div style="
            background: hsl(var(--muted));
            padding: 1rem;
            border-radius: 0.25rem;
          ">
            <p style="font-weight: 600; margin-bottom: 0.5rem;">Errors:</p>
            <ul style="list-style: disc; padding-left: 1.5rem; margin: 0;">
              ${validation.errors.map(e => `<li style="margin: 0.25rem 0; color: hsl(var(--destructive));">${e}</li>`).join('')}
            </ul>
          </div>
          <p style="margin-top: 1.5rem; font-size: 0.875rem; color: hsl(var(--muted-foreground));">
            Please set these environment variables in your cloud provider's dashboard or .env file.
          </p>
        </div>
      </div>
    `;
  }
} else {
  // Initialize monitoring and analytics
  initSentry();
  
  // Initialize analytics (use either Plausible or Google Analytics, not both)
  if (import.meta.env.VITE_PLAUSIBLE_DOMAIN) {
    initPlausible();
  } else if (import.meta.env.VITE_GA_MEASUREMENT_ID) {
    initGoogleAnalytics();
  }

  // Register service worker for push notifications
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('Service Worker registered:', registration);
      })
      .catch((error) => {
        console.error('Service Worker registration failed:', error);
      });
  }

  // Environment is valid, render the app
  createRoot(document.getElementById("root")!).render(<App />);
}
