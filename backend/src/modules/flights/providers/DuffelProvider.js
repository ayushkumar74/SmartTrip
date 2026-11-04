import FlightProvider from './FlightProvider.js';
import { Duffel } from '@duffel/api';
import { markProviderError } from '../../../utils/providerFallback.js';

const sanitizeErrorMessage = (msg) => {
  if (!msg || typeof msg !== 'string') return 'Unknown error';
  return msg
    .replace(/duffel_[a-zA-Z0-9_\-]+/gi, '[REDACTED_TOKEN]')
    .replace(/Bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer [REDACTED_TOKEN]');
};

const classifyDuffelError = (error, context = 'operation') => {
  const status = error.statusCode || error.status || Number(error.message?.match(/\b(4\d\d|5\d\d)\b/)?.[1]) || null;
  const rawMsg = error.message || '';
  const sanitized = sanitizeErrorMessage(rawMsg);

  const isAuthError = status === 401 || status === 403 || /unauthorized|authenticate|api key|token|forbidden/i.test(sanitized);
  const isExpired = status === 410 || /expired|offer_not_found|not found/i.test(sanitized);
  const isServerOrNetwork = status === 429 || status >= 500 || /econnrefused|etimedout|enotfound|fetch failed|timeout|timed out|network|socket|connection reset/i.test(sanitized);

  // Authentication, network, rate-limit, and provider-server failures may use demo inventory.
  const kind = isAuthError || isServerOrNetwork ? 'runtime' : 'client';

  let userMessage;
  if (isExpired && context !== 'search') {
    userMessage = 'This flight offer has expired or is no longer available. Please search again for current fares.';
  } else if (isAuthError) {
    userMessage = 'Duffel authentication failed. Provider credentials may be invalid or expired.';
  } else {
    userMessage = `Failed to ${context} live flights from Duffel: ${sanitized}`;
  }

  const err = new Error(userMessage);
  if (status) err.statusCode = isExpired ? 410 : status;
  if (isExpired) err.isExpired = true;
  if (isAuthError) err.isAuthError = true;

  console.error(`[DuffelProvider] ${context} error (${status || 'unknown status'}):`, sanitized);
  return markProviderError(err, kind);
};

export default class DuffelProvider extends FlightProvider {
  constructor(apiKey) {
    super();
    const key = typeof apiKey === 'string' ? apiKey.trim() : '';
    if (!key) {
      throw new Error('Duffel API key is required to initialize DuffelProvider');
    }
    this.duffel = new Duffel({ token: key });
  }

  /**
   * Normalizes a Duffel Offer into the SmartTrip format.
   * Derives authoritative baggage, conditions, and single real fareOption.
   */
  _normalize(offer) {
    if (!offer || !Array.isArray(offer.slices) || offer.slices.length === 0) {
      throw new Error('Duffel offer structure is invalid');
    }

    const slice = offer.slices[0];
    const segment = slice.segments[0];
    const lastSegment = slice.segments[slice.segments.length - 1];
    const basePrice = parseFloat(offer.total_amount);

    // Parse baggage from passenger baggage allowances if available
    let cabinBaggage = '7kg Included';
    let checkInBaggage = 'Check Airline';
    const pass0 = offer.passengers?.[0];
    if (pass0?.baggages && Array.isArray(pass0.baggages) && pass0.baggages.length > 0) {
      const checked = pass0.baggages.filter(b => b.type === 'checked');
      const carryOn = pass0.baggages.filter(b => b.type === 'carry_on');
      if (checked.length > 0) {
        const count = checked.reduce((sum, b) => sum + (b.quantity || 1), 0);
        checkInBaggage = `${count} checked bag${count > 1 ? 's' : ''}`;
      } else {
        checkInBaggage = '0 Included';
      }
      if (carryOn.length > 0) {
        const count = carryOn.reduce((sum, b) => sum + (b.quantity || 1), 0);
        cabinBaggage = `${count} carry-on bag${count > 1 ? 's' : ''}`;
      }
    }

    // Cancellation & change policies from conditions
    let cancellationFee = 'Check rules';
    if (offer.conditions?.refund_before_departure) {
      const refund = offer.conditions.refund_before_departure;
      if (refund.allowed === false) {
        cancellationFee = 'Non-refundable';
      } else if (refund.allowed === true) {
        cancellationFee = refund.penalty_amount
          ? `Penalty ${refund.penalty_currency || offer.total_currency} ${refund.penalty_amount}`
          : 'Refundable';
      }
    }

    let dateChangeFee = 'Check rules';
    if (offer.conditions?.change_before_departure) {
      const change = offer.conditions.change_before_departure;
      if (change.allowed === false) {
        dateChangeFee = 'Non-changeable';
      } else if (change.allowed === true) {
        dateChangeFee = change.penalty_amount
          ? `Fee ${change.penalty_currency || offer.total_currency} ${change.penalty_amount}`
          : 'Free change';
      }
    }

    // Single authoritative fare option from the real Duffel offer (no invented tiers or markups)
    const fareBrandName = offer.fare_brand_name?.trim() || null;
    const fareName = fareBrandName || 'Standard';
    const fareId = fareBrandName ? fareBrandName.toLowerCase().replace(/[^a-z0-9]+/g, '_') : 'standard';

    const fareOption = {
      id: fareId,
      name: fareName,
      price: basePrice,
      currency: offer.total_currency,
      cabinBaggage,
      checkInBaggage,
      cancellationFee,
      dateChangeFee
    };

    return {
      id: `duffel_${offer.id}`,
      airline: segment.operating_carrier?.name || segment.marketing_carrier?.name || 'Airline',
      airlineCode: segment.operating_carrier?.iata_code || segment.marketing_carrier?.iata_code || null,
      airlineLogoUrl: segment.operating_carrier?.logo_symbol_url || segment.marketing_carrier?.logo_symbol_url || null,
      flightNumber: `${segment.marketing_carrier?.iata_code || segment.operating_carrier?.iata_code || ''}${segment.marketing_carrier_flight_number || ''}`.trim() || 'Flight',
      departureAirport: slice.origin.iata_code,
      departureCity: slice.origin.city_name || slice.origin.name,
      arrivalAirport: slice.destination.iata_code,
      arrivalCity: slice.destination.city_name || slice.destination.name,
      departureTime: slice.segments[0].departing_at,
      arrivalTime: lastSegment.arriving_at,
      duration: slice.duration,
      stops: slice.segments.length - 1,
      cabinClass: slice.segments[0].passengers?.[0]?.cabin_class?.toUpperCase() || 'ECONOMY',
      availableSeats: 9,
      price: basePrice,
      currency: offer.total_currency,
      baggage: offer.passengers?.[0]?.baggages?.length ? `${offer.passengers[0].baggages.length} Included` : 'Check Airline',
      cabinBaggageKg: null,
      cabinBaggagePieces: null,
      checkInBaggageKg: null,
      checkInBaggagePieces: null,
      expiresAt: offer.expires_at || null,
      fareOptions: [fareOption]
    };
  }

  async searchFlights(criteria) {
    if (!criteria.from || !criteria.to || !criteria.date) {
      throw new Error('Missing required search criteria: from, to, date');
    }

    try {
      const offerRequestResponse = await this.duffel.offerRequests.create({
        slices: [
          {
            origin: criteria.from,
            destination: criteria.to,
            departure_date: criteria.date
          }
        ],
        passengers: Array.from({ length: criteria.passengers || 1 }).map(() => ({ type: 'adult' })),
        cabin_class: criteria.cabinClass ? criteria.cabinClass.toLowerCase() : 'economy'
      });

      const offers = offerRequestResponse.data?.offers;
      if (!Array.isArray(offers)) throw new Error('Duffel returned an unusable offers response');

      return offers.map(offer => this._normalize(offer));
    } catch (error) {
      throw classifyDuffelError(error, 'search');
    }
  }

  async getFlightById(id) {
    if (!id || typeof id !== 'string') {
      throw new Error('Flight ID is required');
    }
    const realId = id.replace('duffel_', '');

    try {
      const offerResponse = await this.duffel.offers.get(realId);
      const offer = offerResponse?.data;
      if (!offer) {
        throw new Error('Offer not found');
      }

      if (offer.expires_at && new Date(offer.expires_at) <= new Date()) {
        const expiredErr = new Error('This flight offer has expired. Please search again for current fares.');
        expiredErr.statusCode = 410;
        expiredErr.isExpired = true;
        throw markProviderError(expiredErr, 'client');
      }

      return this._normalize(offer);
    } catch (error) {
      throw classifyDuffelError(error, 'fetch offer');
    }
  }

  async getFareCalendar(criteria) {
    console.warn('[DuffelProvider] getFareCalendar not currently implemented for live Duffel API (limitation).');
    
    const startDate = new Date(criteria.date);
    startDate.setHours(0, 0, 0, 0);
    const calendar = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      calendar.push({
        date: d.toISOString().split('T')[0],
        price: null
      });
    }
    return calendar;
  }
}
