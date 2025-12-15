/**
 * Environment variable validation
 * Validates required environment variables at application startup
 */

const REQUIRED_ENV_VARS = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_PUBLISHABLE_KEY',
] as const;

const OPTIONAL_ENV_VARS = [
  'VITE_STRIPE_PUBLISHABLE_KEY', // Optional - payment features will be disabled if not set
  'VITE_SENTRY_DSN',
  'VITE_PLAUSIBLE_DOMAIN',
  'VITE_GA_MEASUREMENT_ID',
] as const;

export interface EnvValidationResult {
  valid: boolean;
  missing: string[];
  errors: string[];
}

/**
 * Validates that all required environment variables are present
 * @returns Validation result with missing variables and error messages
 */
export function validateEnv(): EnvValidationResult {
  const missing: string[] = [];
  const errors: string[] = [];

  for (const key of REQUIRED_ENV_VARS) {
    const value = import.meta.env[key];
    
    if (!value || value.trim() === '') {
      missing.push(key);
      errors.push(`${key} is required but not set`);
    } else if (value.includes('your_') || value.includes('REPLACE')) {
      errors.push(`${key} appears to contain a placeholder value`);
    }
  }

  return {
    valid: missing.length === 0 && errors.length === 0,
    missing,
    errors,
  };
}

/**
 * Gets a validated environment variable or throws an error
 * @param key Environment variable key
 * @returns The environment variable value
 * @throws Error if the variable is not set
 */
export function getEnv(key: string): string {
  const value = import.meta.env[key];
  
  if (!value || value.trim() === '') {
    throw new Error(`Environment variable ${key} is not set`);
  }
  
  return value;
}

/**
 * Gets an environment variable with a default value
 * @param key Environment variable key
 * @param defaultValue Default value if not set
 * @returns The environment variable value or default
 */
export function getEnvWithDefault(key: string, defaultValue: string): string {
  return import.meta.env[key] || defaultValue;
}

/**
 * Checks if Stripe is configured
 * @returns True if Stripe publishable key is set
 */
export function isStripeConfigured(): boolean {
  const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
  return !!(stripeKey && stripeKey.trim() !== '' && !stripeKey.includes('your_') && !stripeKey.includes('REPLACE'));
}


