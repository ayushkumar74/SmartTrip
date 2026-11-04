import { Router } from 'express';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';
import prisma from '../../config/prisma.js';

const router = Router();

export const createHealthHandler = (dbClient = prisma) => async (req, res) => {
  try {
    await dbClient.$queryRaw`SELECT 1`;

    const providers = {
      duffel: !!process.env.DUFFEL_API_KEY,
      booking: !!process.env.BOOKING_API_KEY,
      googleMaps: !!process.env.GOOGLE_MAPS_API_KEY,
      openMeteo: true // No key required
    };

    sendSuccess(res, 200, 'SmartTrip API is running healthily', {
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: 'connected',
      providers
    });
  } catch (error) {
    console.error('[Health Check] Database connectivity check failed:', error.message);
    sendError(res, 503, 'Database service unavailable');
  }
};

router.get('/', createHealthHandler(prisma));

export default router;
