// Middleware utilities for Supabase Edge Functions

import { checkRateLimit, getRateLimitHeaders } from './rate-limiter.ts';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * Rate limiting middleware
 * Limits requests per user or IP
 */
export function withRateLimit(
  handler: (req: Request) => Promise<Response>,
  options: {
    maxRequests?: number;
    windowMs?: number;
    perUser?: boolean; // If true, rate limit per user, else per IP
  } = {}
) {
  const {
    maxRequests = 100,
    windowMs = 60000, // 1 minute default
    perUser = true,
  } = options;

  return async (req: Request): Promise<Response> => {
    // Handle CORS preflight
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }

    // Get identifier (user ID or IP)
    let identifier = req.headers.get("x-forwarded-for") || 
                     req.headers.get("x-real-ip") || 
                     "unknown";

    // If per-user, try to get user ID from auth token
    if (perUser) {
      const authHeader = req.headers.get("Authorization");
      if (authHeader) {
        try {
          // Extract user ID from token (simplified - in production, verify token)
          const token = authHeader.replace("Bearer ", "");
          // For now, use token hash as identifier
          // In production, decode JWT to get user ID
          identifier = `user_${token.substring(0, 20)}`;
        } catch {
          // Fallback to IP if token invalid
        }
      }
    }

    // Check rate limit
    const rateLimitResult = checkRateLimit({
      maxRequests,
      windowMs,
      identifier,
    });

    // Add rate limit headers
    const headers = {
      ...corsHeaders,
      ...getRateLimitHeaders(rateLimitResult),
    };

    if (!rateLimitResult.allowed) {
      return new Response(
        JSON.stringify({
          error: "Rate limit exceeded",
          message: `Too many requests. Please try again after ${new Date(rateLimitResult.resetTime).toISOString()}`,
        }),
        {
          status: 429,
          headers: {
            ...headers,
            "Content-Type": "application/json",
            "Retry-After": Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000).toString(),
          },
        }
      );
    }

    // Call handler with rate limit headers
    try {
      const response = await handler(req);
      
      // Add rate limit headers to response
      const responseHeaders = new Headers(response.headers);
      Object.entries(headers).forEach(([key, value]) => {
        responseHeaders.set(key, value);
      });

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });
    } catch (error) {
      console.error("Handler error:", error);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        {
          status: 500,
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
        }
      );
    }
  };
}

/**
 * Authentication middleware
 */
export function withAuth(
  handler: (req: Request, userId: string) => Promise<Response>
) {
  return async (req: Request): Promise<Response> => {
    // Handle CORS preflight
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Verify token and get user ID
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return handler(req, user.id);
  };
}

/**
 * Combined auth + rate limit middleware
 */
export function withAuthAndRateLimit(
  handler: (req: Request, userId: string) => Promise<Response>,
  rateLimitOptions?: {
    maxRequests?: number;
    windowMs?: number;
  }
) {
  const authHandler = withAuth(handler);
  return withRateLimit(authHandler, {
    ...rateLimitOptions,
    perUser: true,
  });
}

