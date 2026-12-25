import DatabaseFlightProvider from './providers/DatabaseFlightProvider.js';
import DuffelProvider from './providers/DuffelProvider.js';
import TravelportProvider from './providers/TravelportProvider.js';
import { shouldFallbackToDatabase } from '../../utils/providerFallback.js';
import { isIndianAirportCode, normalizeLegacyCarrier } from './data/curatedFlightCatalog.js';
import prisma from '../../config/prisma.js';
import { buildFlightSeatKey, parseSeatTokens } from '../../utils/flightSeatKey.js';
import { OCCUPIED_DEMO_SEATS, UNAVAILABLE_DEMO_SEATS } from '../../utils/seatPricing.js';
import dotenv from 'dotenv';
dotenv.config();

// Provider Factory Strategy
let activeProvider;
let activeProviderSource = 'database';
const databaseProvider = new DatabaseFlightProvider();

const travelportClientId = typeof process.env.TRAVELPORT_CLIENT_ID === 'string' ? process.env.TRAVELPORT_CLIENT_ID.trim() : '';
const travelportClientSecret = typeof process.env.TRAVELPORT_CLIENT_SECRET === 'string' ? process.env.TRAVELPORT_CLIENT_SECRET.trim() : '';
const travelportUsername = typeof process.env.TRAVELPORT_USERNAME === 'string' ? process.env.TRAVELPORT_USERNAME.trim() : '';
const travelportPassword = typeof process.env.TRAVELPORT_PASSWORD === 'string' ? process.env.TRAVELPORT_PASSWORD.trim() : '';
const travelportPcc = typeof process.env.TRAVELPORT_PCC === 'string' ? process.env.TRAVELPORT_PCC.trim() : '';
const travelportEnv = typeof process.env.TRAVELPORT_ENV === 'string' ? process.env.TRAVELPORT_ENV.trim() : 'preproduction';

const duffelApiKey = typeof process.env.DUFFEL_API_KEY === 'string' ? process.env.DUFFEL_API_KEY.trim() : '';

if (travelportClientId && travelportClientSecret && travelportUsername && travelportPassword) {
  try {
    console.log(`✈️  Initializing Travelport Flight Provider (${travelportEnv})`);
    activeProvider = new TravelportProvider({
      env: travelportEnv,
      clientId: travelportClientId,
      clientSecret: travelportClientSecret,
      username: travelportUsername,
      password: travelportPassword,
      pcc: travelportPcc
    });
    activeProviderSource = 'travelport';
  } catch (initError) {
    console.warn('⚠️  Failed to initialize Travelport Flight Provider; falling back to Database Flight Provider:', initError.message);
    activeProvider = databaseProvider;
  }
} else if (duffelApiKey) {
  try {
    console.log('✈️  Initializing Duffel Flight Provider');
    activeProvider = new DuffelProvider(duffelApiKey);
    activeProviderSource = 'duffel';
  } catch (initError) {
    console.warn('⚠️  Failed to initialize Duffel Flight Provider; using Database Flight Provider:', initError.message);
    activeProvider = databaseProvider;
  }
} else {
  console.log('⚠️  No external flight API configured. Using Database Flight Provider.');
  activeProvider = databaseProvider;
}

export const flightService = {
  /**
   * Search for flights based on criteria
   * @param {Object} criteria { from, to, date, passengers, cabinClass, source, sortBy, sortOrder }
   */
  /**
   * Search for flights based on criteria
   * @param {Object} criteria { from, to, date, passengers, cabinClass, source, sortBy, sortOrder }
   */
  async searchFlights(criteria) {
    const { source = 'auto', sortBy = 'price', sortOrder = 'asc' } = criteria;

    // Sort helper
    const sortFlightList = (list) => {
      list.sort((a, b) => {
        let valA = a[sortBy];
        let valB = b[sortBy];
        
        if (sortBy === 'departure') {
          valA = new Date(a.departureTime).getTime();
          valB = new Date(b.departureTime).getTime();
        } else if (sortBy === 'duration') {
          valA = parseDuration(a.duration);
          valB = parseDuration(b.duration);
        }

        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
      return list;
    };

    // 1. Live GDS search: when activeProvider is configured and source is not explicitly 'demo'
    if (source !== 'demo' && activeProvider && activeProvider !== databaseProvider) {
      let results;
      try {
        results = await activeProvider.searchFlights(criteria);
      } catch (error) {
        if (!shouldFallbackToDatabase(error)) throw error;
        console.warn(`[Flight Provider Fallback] ${activeProviderSource} search failed; using database provider`);
      }

      if (results !== undefined) {
        const liveFlights = (Array.isArray(results) ? results : []).map(f => {
          const normalized = normalizeLegacyCarrier(f.airlineCode, f.airline, f.flightNumber);
          return {
            ...f,
            airline: normalized.airlineName,
            airlineCode: normalized.airlineCode,
            flightNumber: normalized.flightNumber,
            airlineLogoUrl: normalized.airlineLogoUrl || f.airlineLogoUrl,
            source: 'Live',
            providerSource: activeProviderSource,
            isLive: true
          };
        });

        const uniqueLiveCarriers = new Set(liveFlights.map(f => f.airlineCode).filter(Boolean));
        const isDomesticIndia = isIndianAirportCode(criteria.from) && isIndianAirportCode(criteria.to);
        const isSingleCarrierIndiaResponse = isDomesticIndia && liveFlights.length > 0 && uniqueLiveCarriers.size === 1;
        const isTravelportEmptyDomesticRoute = activeProviderSource === 'travelport' && isDomesticIndia && liveFlights.length === 0;
        const needsDiverseDatabaseFallback = isSingleCarrierIndiaResponse || isTravelportEmptyDomesticRoute;

        if (!needsDiverseDatabaseFallback) {
          sortFlightList(liveFlights);
          liveFlights.isLive = true;
          liveFlights.providerSource = activeProviderSource;
          liveFlights.liveFlights = liveFlights;
          liveFlights.demoFlights = [];
          return liveFlights;
        }
        console.warn(`[Flight Provider Diversity] ${activeProviderSource} returned ${liveFlights.length} flight(s) across ${uniqueLiveCarriers.size} airline(s) for ${criteria.from}->${criteria.to}; falling back to curated multi-airline catalog.`);
      }
    }

    // 2. Explicit demo mode, no live provider, or classified provider failure: query database provider
    let dbFlights = [];
    try {
      const results = await databaseProvider.searchFlights(criteria);
      if (Array.isArray(results) && results.length > 0) {
        dbFlights = results.map(f => ({
          ...f,
          source: 'Demo',
          providerSource: 'database',
          isLive: false
        }));
      }
    } catch (dbErr) {
      console.error('❌ [Flight Provider] Database search error:', dbErr.message);
      const err = new Error(`Failed to query database flight offers: ${dbErr.message}`);
      err.statusCode = 500;
      throw err;
    }

    sortFlightList(dbFlights);
    dbFlights.isLive = false;
    dbFlights.providerSource = 'database';
    dbFlights.liveFlights = [];
    dbFlights.demoFlights = dbFlights;
    return dbFlights;
  },

  async getFareCalendar(criteria) {
    const { source = 'auto' } = criteria;
    let calendar = [];

    if (source !== 'demo' && activeProvider && activeProvider !== databaseProvider) {
      try {
        calendar = await activeProvider.getFareCalendar(criteria);
        const items = Array.isArray(calendar) ? calendar : [];
        const todayStr = new Date().toISOString().slice(0, 10);
        const queryableFutureItems = items.filter((item) => item.date > todayStr);
        const allFutureFailed = queryableFutureItems.length > 0 && queryableFutureItems.every((item) => item.status === 'error');
        if (!allFutureFailed) {
          return items.map(item => ({
            ...item,
            source: 'Live',
            isLive: true
          }));
        }
        console.warn(`[Flight Provider Fallback] ${activeProviderSource} fare calendar failed for all future dates; using database provider`);
      } catch (error) {
        if (!shouldFallbackToDatabase(error)) throw error;
        console.warn(`[Flight Provider Fallback] ${activeProviderSource} fare calendar failed; using database provider`);
      }
    }

    // Demo calendar for explicit demo mode or when no live provider is configured
    try {
      const dbCalendar = await databaseProvider.getFareCalendar(criteria);
      if (Array.isArray(dbCalendar)) {
        calendar = dbCalendar.map(item => ({
          ...item,
          source: 'Demo',
          isLive: false
        }));
      }
    } catch (dbErr) {
      console.warn('[Flight Provider] Database calendar failed:', dbErr.message);
    }

    return calendar;
  },

  /**
   * Get specific flight details authoritatively
   * @param {string} flightId Provider-specific flight/offer ID
   */
  async getFlightDetails(flightId) {
    if (!flightId || typeof flightId !== 'string') {
      throw new Error('Flight ID is required');
    }

    // Direct routing for database flights, live provider for live IDs
    const flight = flightId.startsWith('db_')
      ? await databaseProvider.getFlightById(flightId)
      : await activeProvider.getFlightById(flightId);

    try {
      const seatInfo = await this._loadOccupiedSeatsForFlight(flight, flightId);
      return {
        ...flight,
        bookedSeats: seatInfo.bookedSeats,
        occupiedSeats: seatInfo.occupiedSeats,
        unavailableSeats: seatInfo.unavailableSeats,
      };
    } catch (seatErr) {
      console.warn('[Flight Details] Failed to attach seat occupancy:', seatErr.message);
      return flight;
    }
  },

  async _loadOccupiedSeatsForFlight(flight, flightId) {
    const flightKey = buildFlightSeatKey({ ...flight, flightId });
    const [reservations, activeLegacyBookings] = await Promise.all([
      prisma.flightSeatReservation.findMany({
        where: { flightKey },
        select: { seatCode: true },
      }),
      prisma.flightBooking.findMany({
        where: {
          booking: { status: { not: 'CANCELLED' } },
          seat: { not: null },
          departureLocation: String(flight.departureAirport || '').trim().toUpperCase(),
          arrivalLocation: String(flight.arrivalAirport || '').trim().toUpperCase(),
        },
        select: {
          flightNumber: true,
          departureLocation: true,
          arrivalLocation: true,
          departureTime: true,
          externalBookingId: true,
          seat: true,
        },
      }),
    ]);

    const bookedSeatSet = new Set(
      reservations.map((r) => String(r.seatCode || '').trim().toUpperCase()).filter(Boolean)
    );

    for (const row of activeLegacyBookings) {
      if (buildFlightSeatKey(row) === flightKey) {
        for (const token of parseSeatTokens(row.seat)) {
          bookedSeatSet.add(token);
        }
      }
    }

    const bookedSeats = Array.from(bookedSeatSet).sort();
    const occupiedSeats = Array.from(new Set([...OCCUPIED_DEMO_SEATS, ...bookedSeats])).sort();
    const unavailableSeats = Array.from(UNAVAILABLE_DEMO_SEATS).sort();
    return {
      flightId: flight.id || flightId,
      flightKey,
      bookedSeats,
      occupiedSeats,
      unavailableSeats,
    };
  },

  async getFlightSeats(flightId) {
    if (!flightId || typeof flightId !== 'string') {
      throw new Error('Flight ID is required');
    }
    const flight = flightId.startsWith('db_')
      ? await databaseProvider.getFlightById(flightId)
      : await activeProvider.getFlightById(flightId);
    return this._loadOccupiedSeatsForFlight(flight, flightId);
  }
};

function parseDuration(durationStr) {
  if (!durationStr) return 0;
  
  // Handle PT11H30M format (ISO 8601 duration used by some providers like Duffel)
  if (durationStr.startsWith('PT')) {
    let minutes = 0;
    const hMatch = durationStr.match(/(\d+)H/);
    const mMatch = durationStr.match(/(\d+)M/);
    if (hMatch) minutes += parseInt(hMatch[1]) * 60;
    if (mMatch) minutes += parseInt(mMatch[1]);
    return minutes;
  }

  // Handle "7h 15m" format
  let minutes = 0;
  const hMatch = durationStr.match(/(\d+)h/);
  const mMatch = durationStr.match(/(\d+)m/);
  if (hMatch) minutes += parseInt(hMatch[1]) * 60;
  if (mMatch) minutes += parseInt(mMatch[1]);
  return minutes;
}
