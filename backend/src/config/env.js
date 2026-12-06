import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

// Load environment variables from .env file (try cwd first, then backend/.env)
dotenv.config();
try {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
} catch {
  // Ignore fallback resolution if fileURLToPath is unavailable
}

/**
 * Preprocessor that transforms empty strings to undefined so optional variables
 * in .env (e.g. KEY=) do not fail type/format checks.
 */
const emptyToUndefined = (schema) =>
  z.preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), schema);

// Define schema for environment variables to ensure required ones are present
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: emptyToUndefined(z.string().regex(/^\d+$/, 'PORT must be a numeric string').default('5000')),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required').url('DATABASE_URL must be a valid URL'),
  CORS_ORIGIN: emptyToUndefined(z.string().optional()),
  TUNNEL_ORIGIN: emptyToUndefined(z.string().optional()),
  TRUST_PROXY: emptyToUndefined(z.string().optional()),
  SHUTDOWN_TIMEOUT_MS: emptyToUndefined(
    z.string()
      .regex(/^\d+$/, 'SHUTDOWN_TIMEOUT_MS must be a numeric integer')
      .default('10000')
      .transform(Number)
      .pipe(
        z.number()
          .int('SHUTDOWN_TIMEOUT_MS must be an integer')
          .min(5000, 'SHUTDOWN_TIMEOUT_MS must be at least 5000ms (5 seconds)')
          .max(30000, 'SHUTDOWN_TIMEOUT_MS cannot exceed 30000ms (30 seconds)')
      )
  ),

  // JWT Auth
  JWT_SECRET: z.string().min(10, 'JWT_SECRET must be at least 10 characters'),
  JWT_EXPIRES_IN: emptyToUndefined(z.string().default('7d')),

  // Google OAuth (Optional in dev to avoid crashing, but string/url when provided)
  GOOGLE_CLIENT_ID: emptyToUndefined(z.string().optional()),
  GOOGLE_CLIENT_SECRET: emptyToUndefined(z.string().optional()),
  GOOGLE_CALLBACK_URL: emptyToUndefined(z.string().url('GOOGLE_CALLBACK_URL must be a valid URL').optional()),

  // OTP Configuration
  OTP_PROVIDER: z.enum(['dev', 'twilio', 'smtp']).default('dev'),
  OTP_PROVIDER_API_KEY: emptyToUndefined(z.string().optional()),
  OTP_PROVIDER_SENDER_ID: emptyToUndefined(z.string().optional()),

  // Email / SMTP Transport
  SMTP_HOST: emptyToUndefined(z.string().optional()),
  SMTP_PORT: emptyToUndefined(z.string().regex(/^\d+$/, 'SMTP_PORT must be a numeric integer').default('587')),
  SMTP_USER: emptyToUndefined(z.string().optional()),
  SMTP_PASS: emptyToUndefined(z.string().optional()),
  SMTP_FROM: emptyToUndefined(z.string().default('SmartTrip <noreply@smarttrip.com>')),
  SMTP_SECURE: emptyToUndefined(z.enum(['true', 'false']).default('false')),

  // Payment Gateway
  RAZORPAY_KEY_ID: emptyToUndefined(z.string().min(8, 'RAZORPAY_KEY_ID must be at least 8 characters').optional()),
  RAZORPAY_KEY_SECRET: emptyToUndefined(z.string().min(8, 'RAZORPAY_KEY_SECRET must be at least 8 characters').optional()),
  RAZORPAY_WEBHOOK_SECRET: emptyToUndefined(z.string().min(8, 'RAZORPAY_WEBHOOK_SECRET must be at least 8 characters').optional()),
  PAYMENT_DEV_BYPASS_ENABLED: z.enum(['true', 'false']).default('false'),

  // External Flight Providers (Travelport & Duffel)
  TRAVELPORT_ENV: emptyToUndefined(z.enum(['preproduction', 'production', 'prod']).default('preproduction')),
  TRAVELPORT_CLIENT_ID: emptyToUndefined(z.string().min(3, 'TRAVELPORT_CLIENT_ID must be at least 3 characters').optional()),
  TRAVELPORT_CLIENT_SECRET: emptyToUndefined(z.string().min(3, 'TRAVELPORT_CLIENT_SECRET must be at least 3 characters').optional()),
  TRAVELPORT_USERNAME: emptyToUndefined(z.string().min(3, 'TRAVELPORT_USERNAME must be at least 3 characters').optional()),
  TRAVELPORT_PASSWORD: emptyToUndefined(z.string().min(3, 'TRAVELPORT_PASSWORD must be at least 3 characters').optional()),
  TRAVELPORT_PCC: emptyToUndefined(z.string().min(2, 'TRAVELPORT_PCC must be at least 2 characters').optional()),

  DUFFEL_API_KEY: emptyToUndefined(z.string().min(5, 'DUFFEL_API_KEY must be at least 5 characters').optional()),

  // External Hotel Providers (Booking.com)
  BOOKING_API_KEY: emptyToUndefined(z.string().min(5, 'BOOKING_API_KEY must be at least 5 characters').optional()),
  BOOKING_AFFILIATE_ID: emptyToUndefined(z.string().optional()),

  // External Places / Maps APIs
  GOOGLE_MAPS_API_KEY: emptyToUndefined(z.string().min(10, 'GOOGLE_MAPS_API_KEY must be at least 10 characters').optional()),
  GOOGLE_ROUTES_API_KEY: emptyToUndefined(z.string().min(10, 'GOOGLE_ROUTES_API_KEY must be at least 10 characters').optional()),

  // Future Data Science service adapters. Empty URLs keep the adapters disabled.
  DS_RECOMMENDATION_URL: emptyToUndefined(z.string().url('DS_RECOMMENDATION_URL must be a valid URL').optional()),
  DS_PRICE_INTELLIGENCE_URL: emptyToUndefined(z.string().url('DS_PRICE_INTELLIGENCE_URL must be a valid URL').optional()),
  DS_TRIP_PLANNER_URL: emptyToUndefined(z.string().url('DS_TRIP_PLANNER_URL must be a valid URL').optional()),
  DS_ANALYTICS_URL: emptyToUndefined(z.string().url('DS_ANALYTICS_URL must be a valid URL').optional()),
  DS_REQUEST_TIMEOUT_MS: emptyToUndefined(z.string().regex(/^\d+$/, 'DS_REQUEST_TIMEOUT_MS must be numeric').default('5000')),
  DS_SERVICE_AUTH_HEADER: emptyToUndefined(z.string().default('x-ds-service-key')),
  DS_SERVICE_AUTH_SECRET: emptyToUndefined(z.string().optional()),
}).superRefine((data, ctx) => {
  // 1. Production safety: Payment bypass cannot be enabled in production
  if (data.NODE_ENV === 'production' && data.PAYMENT_DEV_BYPASS_ENABLED === 'true') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['PAYMENT_DEV_BYPASS_ENABLED'],
      message: 'PAYMENT_DEV_BYPASS_ENABLED cannot be enabled in production',
    });
  }

  // 2. Razorpay credentials: if either key ID or key secret is provided, both are required
  const hasRazorpayKey = Boolean(data.RAZORPAY_KEY_ID);
  const hasRazorpaySecret = Boolean(data.RAZORPAY_KEY_SECRET);
  if (hasRazorpayKey !== hasRazorpaySecret) {
    if (!hasRazorpayKey) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['RAZORPAY_KEY_ID'],
        message: 'RAZORPAY_KEY_ID is required when RAZORPAY_KEY_SECRET is configured',
      });
    }
    if (!hasRazorpaySecret) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['RAZORPAY_KEY_SECRET'],
        message: 'RAZORPAY_KEY_SECRET is required when RAZORPAY_KEY_ID is configured',
      });
    }
  }

  // 3. Webhook secret validation: if webhook handling is enabled via secret, gateway keys are required
  if (data.RAZORPAY_WEBHOOK_SECRET && (!hasRazorpayKey || !hasRazorpaySecret)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['RAZORPAY_WEBHOOK_SECRET'],
      message: 'RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured when RAZORPAY_WEBHOOK_SECRET is set',
    });
  }

  // 4. Travelport credentials: if any credential is provided, all 4 required credentials must be present
  const tpFields = [
    ['TRAVELPORT_CLIENT_ID', data.TRAVELPORT_CLIENT_ID],
    ['TRAVELPORT_CLIENT_SECRET', data.TRAVELPORT_CLIENT_SECRET],
    ['TRAVELPORT_USERNAME', data.TRAVELPORT_USERNAME],
    ['TRAVELPORT_PASSWORD', data.TRAVELPORT_PASSWORD],
  ];
  const providedTpCount = tpFields.filter(([, v]) => Boolean(v)).length;
  if (providedTpCount > 0 && providedTpCount < 4) {
    for (const [fieldName, val] of tpFields) {
      if (!val) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [fieldName],
          message: `${fieldName} is required when Travelport integration is configured`,
        });
      }
    }
  }

  // 5. OTP Twilio validation: API key required if twilio is selected
  if (data.OTP_PROVIDER === 'twilio' && !data.OTP_PROVIDER_API_KEY) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['OTP_PROVIDER_API_KEY'],
      message: 'OTP_PROVIDER_API_KEY is required when OTP_PROVIDER is twilio',
    });
  }

  // 6. CORS & tunnel origin validation
  if (data.CORS_ORIGIN) {
    try {
      parseAllowedOrigins(data.CORS_ORIGIN, data.NODE_ENV);
    } catch (corsErr) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CORS_ORIGIN'],
        message: corsErr.message,
      });
    }
  }

  if (data.TUNNEL_ORIGIN) {
    try {
      parseTunnelOrigins(data.TUNNEL_ORIGIN);
    } catch (tunnelErr) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['TUNNEL_ORIGIN'],
        message: tunnelErr.message,
      });
    }
  }

  // 7. Trust proxy validation
  if (data.TRUST_PROXY) {
    try {
      parseTrustProxy(data.TRUST_PROXY);
    } catch (proxyErr) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['TRUST_PROXY'],
        message: proxyErr.message,
      });
    }
  }
});

/**
 * Normalizes and validates a single origin string.
 * Must match scheme://host[:port] with no path, query, or wildcard.
 */
export function normalizeOrigin(originStr) {
  if (typeof originStr !== 'string') return null;
  const trimmed = originStr.trim().replace(/\/+$/, '');
  if (!trimmed) return null;

  if (trimmed === '*') {
    throw new Error('Wildcard origin "*" is not permitted when credentials are enabled. Specify explicit origins instead.');
  }

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error(`Invalid origin in CORS_ORIGIN: "${trimmed}". Origins must be in the format scheme://host[:port] (e.g. http://localhost:5173 or https://app.smarttrip.com).`);
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Unsupported protocol in CORS_ORIGIN: "${trimmed}". Only http: and https: protocols are permitted.`);
  }

  if (url.pathname && url.pathname !== '/') {
    throw new Error(`Origin must not contain a path component: "${trimmed}". Remove "${url.pathname}".`);
  }

  if (url.search || url.hash) {
    throw new Error(`Origin must not contain query parameters or fragments: "${trimmed}".`);
  }

  return url.origin;
}

/**
 * Parses and validates the CORS_ORIGIN string into an array of allowed origin strings.
 * In development/test mode, defaults to local Vite/React development origins if absent.
 * In production mode, returns [] if absent to strictly prevent wildcard access.
 */
export function parseAllowedOrigins(corsOriginStr, nodeEnv = 'development') {
  const isDevOrTest = nodeEnv === 'development' || nodeEnv === 'test';
  const defaultLocalOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
  ];

  if (!corsOriginStr || typeof corsOriginStr !== 'string' || corsOriginStr.trim() === '') {
    return isDevOrTest ? defaultLocalOrigins : [];
  }

  const tokens = corsOriginStr.split(',').map((t) => t.trim()).filter(Boolean);
  if (tokens.length === 0) {
    return isDevOrTest ? defaultLocalOrigins : [];
  }

  const origins = [];
  for (const token of tokens) {
    const normalized = normalizeOrigin(token);
    if (normalized) {
      origins.push(normalized);
    }
  }
  return origins;
}

/**
 * Parses explicit HTTPS tunnel origins (e.g. Cloudflare Quick Tunnel URLs).
 * Rejects wildcards, paths, query strings, and non-HTTPS schemes.
 */
export function parseTunnelOrigins(tunnelOriginStr) {
  if (!tunnelOriginStr || typeof tunnelOriginStr !== 'string' || tunnelOriginStr.trim() === '') {
    return [];
  }
  const tokens = tunnelOriginStr.split(',').map((t) => t.trim()).filter(Boolean);
  const origins = [];
  for (const token of tokens) {
    const normalized = normalizeOrigin(token);
    if (normalized) {
      if (!normalized.startsWith('https://')) {
        throw new Error(`Invalid origin in TUNNEL_ORIGIN: "${token}". Tunnel origins must use https://.`);
      }
      origins.push(normalized);
    }
  }
  return origins;
}

/**
 * Parses and validates the TRUST_PROXY configuration for Express reverse-proxy setups.
 * Returns false (direct connection), true, integer hop count, or subnet/IP string.
 */
export function parseTrustProxy(trustProxyStr) {
  if (!trustProxyStr || typeof trustProxyStr !== 'string') {
    return false;
  }
  const trimmed = trustProxyStr.trim();
  const lower = trimmed.toLowerCase();

  if (lower === '' || lower === 'false') {
    return false;
  }
  if (lower === 'true') {
    return true;
  }
  if (/^-?\d+$/.test(lower)) {
    const hops = parseInt(lower, 10);
    if (hops >= 0) {
      return hops;
    }
    throw new Error('Invalid TRUST_PROXY: hop count must be a non-negative integer.');
  }
  if (['loopback', 'linklocal', 'uniquelocal'].includes(lower)) {
    return lower;
  }
  if (/^([a-fA-F0-9.:\/]+(\s*,\s*[a-fA-F0-9.:\/]+)*)$/.test(trimmed)) {
    return trimmed;
  }
  throw new Error(`Invalid TRUST_PROXY configuration: "${trimmed}".`);
}

/**
 * Format validation issues into sanitized objects without exposing secret values.
 */
export function formatEnvErrors(zodError) {
  if (!zodError) return [];
  const list = Array.isArray(zodError.issues)
    ? zodError.issues
    : (Array.isArray(zodError.errors) ? zodError.errors : []);
  return list.map((err) => ({
    path: Array.isArray(err.path) ? err.path.join('.') : String(err.path || ''),
    message: err.message,
  }));
}

/**
 * Validates any environment object against the schema without throwing or exiting.
 */
export function validateEnv(envObj = process.env) {
  return envSchema.safeParse(envObj);
}

// Startup validation against process.env
let env = {};
if (process.env.SKIP_ENV_VALIDATION !== 'true') {
  const _env = validateEnv(process.env);

  if (!_env.success) {
    const sanitized = formatEnvErrors(_env.error);
    console.error('❌ Invalid environment variables:');
    for (const item of sanitized) {
      console.error(`   - ${item.path}: ${item.message}`);
    }
    process.exit(1);
  }

  env = _env.data;
} else {
  const _env = validateEnv(process.env);
  env = _env.success ? _env.data : process.env;
}

export { env };

