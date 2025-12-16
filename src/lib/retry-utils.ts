/**
 * Retry utility with exponential backoff
 * Used for payment operations that may fail due to transient errors
 */

export interface RetryOptions {
  maxAttempts?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  retryableErrors?: string[];
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
  retryableErrors: ['network', 'timeout', 'rate_limit', 'server_error'],
};

/**
 * Retries a function with exponential backoff
 * @param fn Function to retry
 * @param options Retry configuration
 * @returns Result of the function
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // Check if error is retryable
      const errorMessage = error?.message?.toLowerCase() || '';
      const isRetryable = opts.retryableErrors.some(retryableError =>
        errorMessage.includes(retryableError.toLowerCase())
      );

      // Don't retry if it's the last attempt or error is not retryable
      if (attempt === opts.maxAttempts || !isRetryable) {
        throw error;
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        opts.initialDelay * Math.pow(opts.backoffMultiplier, attempt - 1),
        opts.maxDelay
      );

      console.log(`Retry attempt ${attempt}/${opts.maxAttempts} after ${delay}ms`, error.message);
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError || new Error('Retry failed');
}

/**
 * Checks if an error is retryable
 */
export function isRetryableError(error: any): boolean {
  if (!error) return false;
  
  const errorMessage = (error.message || '').toLowerCase();
  const retryablePatterns = [
    'network',
    'timeout',
    'rate_limit',
    'server_error',
    '503',
    '502',
    '504',
    'connection',
  ];

  return retryablePatterns.some(pattern => errorMessage.includes(pattern));
}

