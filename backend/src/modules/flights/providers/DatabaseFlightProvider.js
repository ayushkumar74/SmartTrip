import FlightProvider from './FlightProvider.js';
import prisma from '../../../config/prisma.js';
import { formatFlightIsoTimestamp } from '../../../utils/flightTimezone.js';
import {
  generateCuratedOffers,
  normalizeLegacyCarrier,
  resolveCuratedOfferById,
} from '../data/curatedFlightCatalog.js';

export default class DatabaseFlightProvider extends FlightProvider {
  /**
   * Normalizes DB FlightOffer to SmartTrip standard format
   */
  _normalize(offer) {
    const normalizedCarrier = normalizeLegacyCarrier(
      offer.airline?.iataCode,
      offer.airline?.name,
      offer.flightNumber
    );
    const depIso = formatFlightIsoTimestamp(offer.departureTime, undefined, offer.departureIata, offer.departureAirport?.countryCode);
    const arrIso = formatFlightIsoTimestamp(offer.arrivalTime, undefined, offer.arrivalIata, offer.arrivalAirport?.countryCode);
    const baseFare = parseFloat(offer.priceINR);
    const taxes = 45;
    const totalPrice = parseFloat((baseFare + taxes).toFixed(2));
    const isFullService = ['AI', 'EK', 'SQ', 'BA', 'LH', 'QR', 'AF', 'TG'].includes(normalizedCarrier.airlineCode);
    const isRefundable = isFullService || offer.cabinClass !== 'ECONOMY';

    return {
      id: `db_${offer.id}`,
      source: 'Demo',
      providerSource: 'database',
      inventoryType: 'DEMO',
      isLive: false,
      airline: normalizedCarrier.airlineName,
      flightNumber: normalizedCarrier.flightNumber,
      departureAirport: offer.departureIata,
      departureCity: offer.departureAirport?.city || offer.departureIata,
      departureCountryCode: offer.departureAirport?.countryCode,
      arrivalAirport: offer.arrivalIata,
      arrivalCity: offer.arrivalAirport?.city || offer.arrivalIata,
      arrivalCountryCode: offer.arrivalAirport?.countryCode,
      departureTime: depIso,
      arrivalTime: arrIso,
      departureDate: depIso.slice(0, 10),
      arrivalDate: arrIso.slice(0, 10),
      duration: `${Math.floor(offer.durationMinutes / 60)}h ${offer.durationMinutes % 60}m`,
      stops: offer.stops,
      cabinClass: offer.cabinClass,
      availableSeats: offer.availableSeats,
      price: baseFare,
      baseFare,
      taxes,
      totalPrice,
      currency: 'INR',
      fareBreakdown: {
        baseFare,
        taxes,
        total: totalPrice,
        currency: 'INR',
      },
      isRefundable,
      refundability: isRefundable ? 'Partially Refundable (Free on Flex)' : 'Non-refundable on Saver (Free on Flex)',
      fareConditions: {
        refundable: isRefundable,
        cancellationFee: isRefundable ? '₹2,500' : 'Non-refundable (Saver)',
        dateChangeFee: isRefundable ? '₹1,500' : '₹3,000',
        baggageIncluded: offer.baggageAllowance,
      },
      baggage: offer.baggageAllowance,
      cabinBaggageKg: offer.cabinBaggageKg,
      cabinBaggagePieces: offer.cabinBaggagePieces,
      checkInBaggageKg: offer.checkInBaggageKg,
      checkInBaggagePieces: offer.checkInBaggagePieces,
      airlineCode: normalizedCarrier.airlineCode,
      airlineIcaoCode: normalizedCarrier.airlineIcaoCode || offer.airline?.icaoCode,
      airlineLogoUrl: normalizedCarrier.airlineLogoUrl || offer.airline?.logoUrl
    };
  }

  async _loadAirportMap(codes = []) {
    const cleanCodes = [...new Set(codes.map((c) => String(c || '').trim().toUpperCase()).filter(Boolean))];
    if (cleanCodes.length === 0) return new Map();
    const airports = await prisma.airport.findMany({
      where: { iataCode: { in: cleanCodes } },
      select: { iataCode: true, name: true, city: true, countryCode: true },
    });
    return new Map(airports.map((airport) => [airport.iataCode, airport]));
  }

  async _withAirportNames(offers) {
    const codes = [...new Set(offers.flatMap((offer) => [offer.departureIata, offer.arrivalIata]))];
    const byCode = await this._loadAirportMap(codes);
    return offers.map((offer) => ({
      ...offer,
      departureAirport: byCode.get(offer.departureIata),
      arrivalAirport: byCode.get(offer.arrivalIata),
    }));
  }

  async searchFlights(criteria = {}) {
    let whereClause = { active: true, priceINR: { gte: 1000 } };

    if (criteria.from) {
      whereClause.departureIata = { equals: criteria.from.trim(), mode: 'insensitive' };
    }
    if (criteria.to) {
      whereClause.arrivalIata = { equals: criteria.to.trim(), mode: 'insensitive' };
    }
    if (criteria.cabinClass) {
      whereClause.cabinClass = { equals: criteria.cabinClass.trim(), mode: 'insensitive' };
    }

    const passengerCount = Math.max(1, Number(criteria.passengers || criteria.adults) || 1);
    whereClause.availableSeats = { gte: passengerCount };

    const dateStr = typeof criteria.date === 'string' ? criteria.date.split('T')[0] : '';

    // Robust UTC date match (covers entire calendar day regardless of local time)
    if (criteria.date) {
      if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        const [year, month, day] = dateStr.split('-').map(Number);
        const startOfDay = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
        const endOfDay = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
        whereClause.departureTime = {
          gte: startOfDay,
          lte: endOfDay,
        };
      } else {
        const targetDate = new Date(criteria.date);
        const nextDay = new Date(targetDate);
        nextDay.setDate(nextDay.getDate() + 1);
        whereClause.departureTime = {
          gte: targetDate,
          lt: nextDay,
        };
      }
    }

    const offers = await prisma.flightOffer.findMany({
      where: whereClause,
      include: { airline: true },
      take: criteria.limit ? Number(criteria.limit) : 100,
    });

    const enrichedOffers = await this._withAirportNames(offers);
    const dbNormalized = enrichedOffers.map(offer => {
      const normalized = this._normalize(offer);
      normalized.fareOptions = this._generateFareOptions(normalized.price, {
        isFullService: ['AI', 'EK', 'SQ', 'BA', 'LH', 'QR', 'AF', 'TG'].includes(normalized.airlineCode),
        checkInKg: normalized.checkInBaggageKg || 15,
        cabinKg: normalized.cabinBaggageKg || 7,
      });
      return normalized;
    });

    // Augment with structured curated multi-airline route inventory when from/to/date specified
    let combined = dbNormalized;
    if (criteria.from && criteria.to && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const airportMap = await this._loadAirportMap([criteria.from, criteria.to, 'DEL', 'BOM', 'BLR', 'HYD', 'MAA', 'CCU']);
      const curated = generateCuratedOffers(
        {
          from: criteria.from,
          to: criteria.to,
          date: dateStr,
          cabinClass: criteria.cabinClass || 'ECONOMY',
          passengers: passengerCount,
        },
        airportMap
      );
      if (curated.length > 0) {
        const seenFlightNums = new Set(dbNormalized.map((f) => `${f.airlineCode}:${f.flightNumber}`));
        const uniqueCurated = curated.filter((f) => !seenFlightNums.has(`${f.airlineCode}:${f.flightNumber}`));
        combined = [...dbNormalized, ...uniqueCurated];
      }
    }

    return combined;
  }

  async getFlightById(id) {
    if (String(id || '').startsWith('db_sched_')) {
      const parts = String(id).slice('db_sched_'.length).split('_');
      const airportMap = parts.length >= 2 ? await this._loadAirportMap([parts[0], parts[1], 'DEL', 'BOM', 'BLR', 'HYD', 'MAA', 'CCU']) : new Map();
      const curated = resolveCuratedOfferById(id, airportMap);
      if (!curated) {
        throw new Error('Flight offer not found');
      }
      return curated;
    }

    // ID will come as db_UUID
    const realId = id.replace('db_', '');
    
    const offer = await prisma.flightOffer.findUnique({
      where: { id: realId },
      include: { airline: true }
    });

    if (!offer) {
      throw new Error('Database flight offer not found');
    }

    const [enrichedOffer] = await this._withAirportNames([offer]);
    const normalized = this._normalize(enrichedOffer);
    normalized.fareOptions = this._generateFareOptions(normalized.price, {
      isFullService: ['AI', 'EK', 'SQ', 'BA', 'LH', 'QR', 'AF', 'TG'].includes(normalized.airlineCode),
      checkInKg: normalized.checkInBaggageKg || 15,
      cabinKg: normalized.cabinBaggageKg || 7,
    });
    return normalized;
  }

  _generateFareOptions(basePrice, { isFullService = false, checkInKg = 15, cabinKg = 7 } = {}) {
    if (typeof basePrice !== 'number' || isNaN(basePrice) || basePrice < 1000) {
      return [];
    }
    const flexCheckInKg = Math.max(25, Number(checkInKg) || 15);
    return [
      {
        id: 'saver',
        name: 'Saver',
        price: basePrice,
        currency: 'INR',
        cabinBaggage: `${cabinKg}kg`,
        checkInBaggage: `${checkInKg}kg`,
        cancellationFee: isFullService ? '₹2,500' : 'Non-refundable',
        dateChangeFee: '₹3,000',
        seatSelection: 'Optional paid add-on',
        meal: 'Optional paid add-on',
        source: 'Demo',
        isLive: false
      },
      {
        id: 'standard',
        name: 'Standard',
        price: basePrice + 1200,
        currency: 'INR',
        cabinBaggage: `${cabinKg}kg`,
        checkInBaggage: `${checkInKg}kg`,
        cancellationFee: '₹2,500',
        dateChangeFee: '₹1,500',
        seatSelection: 'Optional paid add-on',
        meal: 'Optional paid add-on',
        source: 'Demo',
        isLive: false
      },
      {
        id: 'flex',
        name: 'Flex',
        price: basePrice + 3500,
        currency: 'INR',
        cabinBaggage: `${cabinKg}kg`,
        checkInBaggage: `${flexCheckInKg}kg`,
        cancellationFee: 'Free',
        dateChangeFee: 'Free',
        seatSelection: 'Free standard seat option',
        meal: 'Complimentary snack/meal',
        source: 'Demo',
        isLive: false
      }
    ];
  }

  async getFareCalendar(criteria) {
    if (!criteria.from || !criteria.to || !criteria.date) {
      throw new Error('Missing required search criteria for calendar: from, to, date');
    }

    const [y, m, dayNum] = criteria.date.split('-').map(Number);
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(Date.UTC(y, m - 1, dayNum + i, 0, 0, 0));
      dates.push(d.toISOString().split('T')[0]);
    }

    const startDate = new Date(Date.UTC(y, m - 1, dayNum, 0, 0, 0));
    const endDate = new Date(Date.UTC(y, m - 1, dayNum + 7, 0, 0, 0));

    const whereClause = {
      active: true,
      priceINR: { gte: 1000 },
      departureIata: { equals: criteria.from, mode: 'insensitive' },
      arrivalIata: { equals: criteria.to, mode: 'insensitive' },
      departureTime: {
        gte: startDate,
        lt: endDate
      }
    };

    if (criteria.cabinClass) {
      whereClause.cabinClass = { equals: criteria.cabinClass, mode: 'insensitive' };
    }

    const [offers, airportMap] = await Promise.all([
      prisma.flightOffer.findMany({
        where: whereClause,
        select: {
          departureTime: true,
          priceINR: true
        },
        orderBy: {
          priceINR: 'asc'
        }
      }),
      this._loadAirportMap([criteria.from, criteria.to]),
    ]);

    const passengerCount = Math.max(1, Number(criteria.passengers || criteria.adults) || 1);
    const minPriceByDate = new Map();
    for (const offer of offers) {
      const dateStr = offer.departureTime.toISOString().split('T')[0];
      const price = parseFloat(offer.priceINR);
      if (!minPriceByDate.has(dateStr) || price < minPriceByDate.get(dateStr)) {
        minPriceByDate.set(dateStr, price);
      }
    }

    for (const dateStr of dates) {
      const curated = generateCuratedOffers(
        {
          from: criteria.from,
          to: criteria.to,
          date: dateStr,
          cabinClass: criteria.cabinClass || 'ECONOMY',
          passengers: passengerCount,
        },
        airportMap
      );
      for (const item of curated) {
        if (!minPriceByDate.has(dateStr) || item.price < minPriceByDate.get(dateStr)) {
          minPriceByDate.set(dateStr, item.price);
        }
      }
    }

    return dates.map(dateStr => {
      const price = minPriceByDate.get(dateStr) ?? null;
      return {
        date: dateStr,
        price,
        isLive: false,
        source: 'Demo',
        status: price !== null ? 'available' : 'no_flights'
      };
    });
  }
}
