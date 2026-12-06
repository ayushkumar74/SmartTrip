import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';

import { parseAllowedOrigins, parseTunnelOrigins, parseTrustProxy } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import healthRoutes from './modules/health/health.route.js';
import authRoutes from './modules/auth/auth.route.js';
import flightRoutes from './modules/flights/flights.route.js';
import hotelRoutes from './modules/hotels/hotels.route.js';
import bookingRoutes from './modules/bookings/bookings.route.js';
import notificationRoutes from './modules/notifications/notifications.route.js';
import searchRoutes from './modules/search/search.route.js';
import wishlistRoutes from './modules/wishlist/wishlist.route.js';
import placesRoutes from './modules/places/places.route.js';
import tripRoutes from './modules/trips/trips.route.js';
import paymentRoutes from './modules/payments/payments.route.js';
import userRoutes from './modules/users/users.route.js';
import adminRoutes from './modules/admin/admin.route.js';
import dataScienceRoutes from './modules/data-science/dataScience.route.js';
import packageRoutes from './modules/packages/packages.route.js';
import weatherRoutes from './modules/weather/weather.route.js';

export function createApp(options = {}) {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV ?? 'development';
  const rawCorsOrigin = Object.prototype.hasOwnProperty.call(options, 'corsOrigin')
    ? options.corsOrigin
    : process.env.CORS_ORIGIN;
  const rawTunnelOrigin = Object.prototype.hasOwnProperty.call(options, 'tunnelOrigin')
    ? options.tunnelOrigin
    : process.env.TUNNEL_ORIGIN;
  const rawTrustProxy = Object.prototype.hasOwnProperty.call(options, 'trustProxy')
    ? options.trustProxy
    : process.env.TRUST_PROXY;

  const app = express();

  // Configure reverse-proxy trust if specified in environment
  const trustProxySetting = parseTrustProxy(rawTrustProxy);
  if (trustProxySetting !== false) {
    app.set('trust proxy', trustProxySetting);
  }

  // Security HTTP headers
  app.use(helmet());

  // CORS config (allow frontend to access API with credentials)
  const allowedOrigins = parseAllowedOrigins(rawCorsOrigin, nodeEnv);
  const tunnelOrigins = parseTunnelOrigins(rawTunnelOrigin);
  const allowedOriginSet = new Set([...allowedOrigins, ...tunnelOrigins]);

  app.use(cors({
    origin: (origin, callback) => {
      // Allow non-browser requests with no Origin header (e.g. server-to-server, curl, health checks)
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOriginSet.has(origin)) {
        return callback(null, true);
      }
      // Reject disallowed origin without setting Access-Control-Allow-Origin
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true,
  }));

  // Basic Request Logging Middleware (Must be before rate limiter)
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      console.log(`[${req.method}] ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
    });
    next();
  });

  // Rate limiting (basic anti-spam)
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: nodeEnv === 'development' ? 1000 : 100, // Higher limit for local dev
    standardHeaders: true,
    legacyHeaders: false,
    validate: { xForwardedForHeader: false },
    message: {
      success: false,
      message: 'Too many requests, please try again later.'
    }
  });
  app.use('/api', limiter);

  // Built-in middleware for parsing JSON and urlencoded payloads
  app.use(express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf.toString();
    }
  }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // --- Routes ---
  app.use('/api/v1/health', healthRoutes);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/search', searchRoutes);
  app.use('/api/v1/wishlist', wishlistRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/data-science', dataScienceRoutes);
  app.use('/api/v1/packages', packageRoutes);

  // Stub routes for other modules (To be implemented later)
  // app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/flights', flightRoutes);
  app.use('/api/v1/hotels', hotelRoutes);
  app.use('/api/v1/bookings', bookingRoutes);
  app.use('/api/v1/weather', weatherRoutes);
  // app.use('/api/v1/payments', paymentRoutes);
  // app.use('/api/v1/cancellations', cancellationRoutes);
  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/places', placesRoutes);
  app.use('/api/v1/trips', tripRoutes);
  app.use('/api/v1/payments', paymentRoutes);
  // app.use('/api/v1/admin', adminRoutes);
  // app.use('/api/v1/external', externalRoutes);
  // app.use('/api/v1/data-science', dataScienceRoutes);

  // Global Error Handler
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;

