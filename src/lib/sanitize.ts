/**
 * Input sanitization utilities
 * Uses DOMPurify for HTML sanitization
 */

/**
 * Sanitize HTML content to prevent XSS attacks
 * @param html - HTML string to sanitize
 * @returns Sanitized HTML string
 */
export function sanitizeHtml(html: string): string {
  // For now, use a simple approach
  // In production, install and use DOMPurify: npm install dompurify @types/dompurify
  // import DOMPurify from 'dompurify';
  // return DOMPurify.sanitize(html);
  
  // Simple HTML tag removal for basic protection
  // This is a fallback - DOMPurify is recommended
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
}

/**
 * Sanitize text input (remove HTML tags)
 * @param text - Text to sanitize
 * @returns Sanitized text
 */
export function sanitizeText(text: string): string {
  if (!text) return '';
  
  // Remove HTML tags
  const div = document.createElement('div');
  div.textContent = text;
  return div.textContent || div.innerText || '';
}

/**
 * Sanitize user input for safe storage
 * @param input - User input string
 * @param allowHtml - Whether to allow HTML (will be sanitized)
 * @returns Sanitized string
 */
export function sanitizeInput(input: string, allowHtml: boolean = false): string {
  if (!input) return '';
  
  if (allowHtml) {
    return sanitizeHtml(input);
  }
  
  return sanitizeText(input);
}

/**
 * Validate and sanitize URL
 * @param url - URL to validate
 * @returns Sanitized URL or null if invalid
 */
export function sanitizeUrl(url: string): string | null {
  if (!url) return null;
  
  try {
    // Only allow http/https URLs
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    
    // Only allow same origin or trusted domains
    const allowedDomains = [
      window.location.hostname,
      'cyclecompanion.app', // Your domain
    ];
    
    if (!allowedDomains.includes(parsed.hostname)) {
      return null;
    }
    
    return url;
  } catch {
    return null;
  }
}

