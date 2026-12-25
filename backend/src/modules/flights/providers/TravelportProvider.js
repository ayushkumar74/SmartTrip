import FlightProvider from './FlightProvider.js';
import prisma from '../../../config/prisma.js';
import { markProviderError } from '../../../utils/providerFallback.js';
import { formatFlightIsoTimestamp } from '../../../utils/flightTimezone.js';

const AIRLINE_NAMES = {
  'AI': 'Air India',
  '6E': 'IndiGo',
  'IX': 'Air India Express',
  'SG': 'SpiceJet',
  'UK': 'Air India',
  'QP': 'Akasa Air',
  '9I': 'Alliance Air',
  'EK': 'Emirates',
  'BA': 'British Airways',
  'SQ': 'Singapore Airlines',
  'QR': 'Qatar Airways',
  'LH': 'Lufthansa',
};

const sanitizeErrorMessage = (msg) => {
  if (!msg || typeof msg !== 'string') return 'Unknown error';
  return msg
    .replace(/Bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/client_secret=[^&\s]+/gi, 'client_secret=[REDACTED_SECRET]')
    .replace(/password=[^&\s]+/gi, 'password=[REDACTED_PASSWORD]');
};

const classifyTravelportError = (error, context = 'operation') => {
  const status = error.statusCode || error.status || Number(error.message?.match(/\b(4\d\d|5\d\d)\b/)?.[1]) || null;
  const rawMsg = error.message || '';
  const sanitized = sanitizeErrorMessage(rawMsg);

  const isAuthError = status === 401 || status === 403 || /unauthorized|authenticate|token|forbidden|2500|2501/i.test(sanitized);
  const isExpired = status === 410 || /expired|not found/i.test(sanitized);
  const isServerOrNetwork = status === 429 || status >= 500 || /econnrefused|etimedout|enotfound|fetch failed|timeout|timed out|network|socket|connection reset/i.test(sanitized);

  let userMessage;
  const isSameDay = error.isSameDayError || /same-day/i.test(sanitized);
  // Same-day limitations are actionable request failures, not provider outages.
  const kind = !isSameDay && (isAuthError || isServerOrNetwork) ? 'runtime' : 'client';

  if (isExpired && context !== 'search') {
    userMessage = 'This flight offer has expired or is no longer available. Please search again for current fares.';
  } else if (isAuthError) {
    userMessage = 'Travelport authentication or authorization failed. Provider credentials or access group may be unconfigured.';
  } else if (isSameDay) {
    userMessage = sanitized.replace(/^(Failed to [^:]+:\s*)+/i, '');
  } else {
    const cleanMsg = sanitized.replace(/^(Failed to [^:]+:\s*)+/i, '');
    userMessage = `Failed to ${context} live flights from Travelport: ${cleanMsg}`;
  }

  const err = new Error(userMessage);
  if (status) err.statusCode = isExpired ? 410 : status;
  if (isExpired) err.isExpired = true;
  if (isAuthError) err.isAuthError = true;
  if (isSameDay) err.isSameDayError = true;

  console.error(`[TravelportProvider] ${context} error (${status || 'unknown status'}):`, sanitized);
  return markProviderError(err, kind);
};

export default class TravelportProvider extends FlightProvider {
  /**
   * @param {Object} config
   * @param {string} [config.env]
   * @param {string} config.clientId
   * @param {string} config.clientSecret
   * @param {string} config.username
   * @param {string} config.password
   * @param {string} config.pcc
   */
  constructor(config = {}) {
    super();

    this.env = (config.env || process.env.TRAVELPORT_ENV || 'preproduction').toLowerCase();
    this.clientId = (config.clientId || process.env.TRAVELPORT_CLIENT_ID || '').trim();
    this.clientSecret = (config.clientSecret || process.env.TRAVELPORT_CLIENT_SECRET || '').trim();
    this.username = (config.username || process.env.TRAVELPORT_USERNAME || '').trim();
    this.password = (config.password || process.env.TRAVELPORT_PASSWORD || '').trim();
    this.pcc = (config.pcc || process.env.TRAVELPORT_PCC || '').trim();

    if (!this.clientId || !this.clientSecret || !this.username || !this.password) {
      throw new Error('Travelport credentials (clientId, clientSecret, username, password) are required');
    }

    const isProd = this.env === 'production' || this.env === 'prod';
    this.authUrl = isProd
      ? 'https://auth.travelport.net/oauth/token'
      : 'https://auth.pp.travelport.net/oauth/token';

    this.searchUrl = isProd
      ? 'https://api.travelport.net/11/air/catalog/search/catalogproductofferings'
      : 'https://api.pp.travelport.net/11/air/catalog/search/catalogproductofferings';

    // OAuth token caching
    this.cachedToken = null;
    this.tokenExpiresAt = 0;

    // In-memory cache for fast flight details retrieval (TTL: 30 minutes)
    this.offeringsCache = new Map();

    // Request-level search cache (TTL: 5 minutes)
    this.searchCache = new Map();

    // In-flight searches deduplication map to prevent redundant concurrent upstream requests
    this.inFlightSearches = new Map();

    // Dedicated 7-day fare calendar cache (TTL: 5 minutes)
    this.calendarCache = new Map();

    // In-flight calendar deduplication map to prevent redundant concurrent upstream requests
    this.inFlightCalendars = new Map();

    // Dedicated daily fare cache to share lowest price across overlapping calendar windows (TTL: 10 minutes)
    this.dailyFareCache = new Map();

    // Global upstream concurrency semaphore to enforce Travelport pre-production rate limit
    this.activeUpstreamRequests = 0;
    this.upstreamWaitQueue = [];
    this.MAX_UPSTREAM_CONCURRENCY = 3;

    // Deduplication promise for OAuth token retrieval
    this.tokenPromise = null;
  }

  async _acquireUpstreamSlot(signal) {
    if (signal?.aborted) {
      throw new Error('Upstream slot acquisition aborted');
    }
    if (this.activeUpstreamRequests < this.MAX_UPSTREAM_CONCURRENCY) {
      this.activeUpstreamRequests++;
      return;
    }
    return new Promise((resolve, reject) => {
      const waiter = () => {
        if (signal) signal.removeEventListener('abort', onAbort);
        resolve();
      };
      const onAbort = () => {
        const idx = this.upstreamWaitQueue.indexOf(waiter);
        if (idx !== -1) {
          this.upstreamWaitQueue.splice(idx, 1);
        }
        reject(new Error('Upstream slot acquisition aborted'));
      };
      if (signal) {
        signal.addEventListener('abort', onAbort, { once: true });
      }
      this.upstreamWaitQueue.push(waiter);
    });
  }

  _releaseUpstreamSlot() {
    if (this.upstreamWaitQueue.length > 0) {
      // Transfer active slot directly to next queued waiter without counter decrement (prevents barging race)
      const next = this.upstreamWaitQueue.shift();
      next();
    } else {
      this.activeUpstreamRequests = Math.max(0, this.activeUpstreamRequests - 1);
    }
  }

  /**
   * Obtain and cache the OAuth token using password grant.
   * Reuses token until 60 seconds before expiry.
   */
  async getAuthToken(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && this.cachedToken && this.tokenExpiresAt > now + 60 * 1000) {
      return this.cachedToken;
    }
    if (this.tokenPromise) {
      return this.tokenPromise;
    }

    const fetchToken = async () => {
      try {
        const params = new URLSearchParams();
        params.append('grant_type', 'password');
        params.append('username', this.username);
        params.append('password', this.password);
        params.append('client_id', this.clientId);
        params.append('client_secret', this.clientSecret);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        let response;
        try {
          response = await fetch(this.authUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params.toString(),
            signal: controller.signal
          });
        } finally {
          clearTimeout(timeoutId);
        }

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          throw new Error(`Authentication failed with HTTP ${response.status}: ${sanitizeErrorMessage(errorText)}`);
        }

        const data = await response.json();
        if (!data.access_token) {
          throw new Error('No access_token received from Travelport OAuth gateway');
        }

        this.cachedToken = data.access_token;
        // Cap token cache lifetime at 20 minutes (1200s) to guard against pre-production session expiry
        const expiresInSec = Math.min(Number(data.expires_in) || 1200, 1200);
        this.tokenExpiresAt = Date.now() + (expiresInSec * 1000);

        return this.cachedToken;
      } catch (err) {
        this.cachedToken = null;
        this.tokenExpiresAt = 0;
        throw classifyTravelportError(err, 'authenticate');
      } finally {
        this.tokenPromise = null;
      }
    };

    this.tokenPromise = fetchToken();
    return this.tokenPromise;
  }

  /**
   * Search flights using Travelport CatalogProductOfferings
   * @param {Object} criteria - Search criteria { from, to, date, passengers, adults, cabinClass }
   */
  async searchFlights(criteria) {
    if (!criteria.from || !criteria.to || !criteria.date) {
      throw new Error('Missing required search criteria: from, to, date');
    }

    const passengerCount = Math.max(1, Number(criteria.adults || criteria.passengers || 1));
    const cabin = (criteria.cabinClass || 'ECONOMY').toUpperCase();
    const cacheKey = `${criteria.from.toUpperCase()}_${criteria.to.toUpperCase()}_${criteria.date}_${passengerCount}_${cabin}`;

    const cached = this.searchCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    // Deduplicate identical in-flight searches to prevent redundant upstream requests
    if (this.inFlightSearches.has(cacheKey)) {
      return this.inFlightSearches.get(cacheKey);
    }

    const executeSearch = async (isRetry = false) => {
      try {
        const token = await this.getAuthToken(isRetry);

        const searchPayload = {
          CatalogProductOfferingsQueryRequest: {
            CatalogProductOfferingsRequest: {
              "@type": "CatalogProductOfferingsRequestAir",
              "maxOfferingsPerRequestedProduct": 25,
              "maxNumberOfUpsellsToReturn": 4,
              "contentSourceList": ["GDS"],
              "PassengerCriteria": [
                {
                  "number": passengerCount,
                  "passengerTypeCode": "ADT"
                }
              ],
              "SearchCriteriaFlight": [
                {
                  "@type": "SearchCriteriaFlight",
                  "departureDate": criteria.date,
                  "From": {
                    "value": criteria.from.toUpperCase()
                  },
                  "To": {
                    "value": criteria.to.toUpperCase()
                  }
                }
              ]
            }
          }
        };

        const headers = {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Cache-Control': 'no-cache'
        };

        if (this.pcc) {
          headers['TVP-PCC-CORE'] = this.pcc;
          headers['XAUTH_TRAVELPORT_ACCESSGROUP_1G'] = this.pcc;
        }

        // Bounded 35-second timeout to accommodate Travelport pre-production catalog search duration
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 35000);

        await this._acquireUpstreamSlot(controller.signal);
        let res;
        try {
          res = await fetch(this.searchUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify(searchPayload),
            signal: controller.signal
          });
        } finally {
          this._releaseUpstreamSlot();
          clearTimeout(timeoutId);
        }

        const data = await res.json().catch(() => null);

        if (!res.ok) {
          if (res.status === 401 && !isRetry) {
            console.warn('[TravelportProvider] 401 Unauthorized received. Refreshing token and retrying search once...');
            this.cachedToken = null;
            this.tokenExpiresAt = 0;
            return await executeSearch(true);
          }
          if (res.status === 401) {
            this.cachedToken = null;
            this.tokenExpiresAt = 0;
          }
          const errDetail = data?.CatalogProductOfferingsResponse?.Result?.Error?.[0];
          const msg = errDetail
            ? `Travelport error [${errDetail.SourceCode || 'unknown'}]: ${errDetail.Message || 'Failed'}`
            : `HTTP ${res.status}`;
          const error = new Error(msg);
          error.statusCode = res.status;
          throw error;
        }

        // Check for internal Travelport errors embedded within HTTP 200 responses
        const errList = data?.CatalogProductOfferingsResponse?.Result?.Error;
        if (Array.isArray(errList) && errList.length > 0) {
          const firstErr = errList[0];
          const msg = firstErr.Message || 'Unknown Travelport error';
          const code = String(firstErr.SourceCode || firstErr.StatusCode || 'unknown');
          const isHostOrCommError = /communication error|host error|host down|socket|timeout|timed out/i.test(msg) || code === '2599';
          const todayStr = new Date().toISOString().slice(0, 10);
          const isToday = criteria.date === todayStr;

          if (isHostOrCommError && isToday) {
            const userFriendlyMsg = `Same-day live flight search for today (${criteria.date}) is not supported by the airline GDS pre-production host. Please choose a future travel date.`;
            const error = new Error(userFriendlyMsg);
            error.statusCode = 503;
            error.isHostError = true;
            error.isSameDayError = true;
            throw error;
          }

          if (code === '2599') {
            const userFriendlyMsg = `Travelport host communication error [2599]: ${msg}`;
            const error = new Error(userFriendlyMsg);
            error.statusCode = 503;
            error.isHostError = true;
            error.isSameDayError = false;
            throw error;
          }

          if (isHostOrCommError && !isRetry) {
            console.warn(`[TravelportProvider] Host communication error [${code}]: ${msg}. Retrying search once...`);
            await new Promise((r) => setTimeout(r, 400));
            return await executeSearch(true);
          }

          if (isHostOrCommError) {
            const userFriendlyMsg = `Travelport host communication error [${code}]: ${msg}`;
            const error = new Error(userFriendlyMsg);
            error.statusCode = 503;
            error.isHostError = true;
            error.isSameDayError = false;
            throw error;
          }

          const isGenuineNoAvailability = /no availability|no flight|no schedule|not found|no offering|no offer|no fare/i.test(msg) || code === '9000';
          if (!isGenuineNoAvailability) {
            const error = new Error(`Travelport error [${code}]: ${msg}`);
            error.statusCode = firstErr.StatusCode || res.status;
            throw error;
          }
        }

        const normalized = await this._normalizeOfferings(data);

        // Store in 5-minute request-level cache ONLY if results exist (do not lock in empty responses)
        if (Array.isArray(normalized) && normalized.length > 0) {
          const validPrices = normalized.map(f => f.price).filter(p => typeof p === 'number' && p > 0);
          const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : null;
          const dailyKey = `${criteria.from.toUpperCase()}_${criteria.to.toUpperCase()}_${criteria.date}_${passengerCount}_${cabin}`;
          this.dailyFareCache.set(dailyKey, {
            data: {
              date: criteria.date,
              price: minPrice,
              isLive: true,
              source: 'Live',
              status: minPrice !== null ? 'available' : 'no_flights'
            },
            expiresAt: Date.now() + 10 * 60 * 1000
          });

          this.searchCache.set(cacheKey, {
            data: normalized,
            expiresAt: Date.now() + 5 * 60 * 1000
          });
        }

        return normalized;
      } catch (error) {
        throw classifyTravelportError(error, 'search');
      }
    };

    const startTime = Date.now();
    const searchPromise = executeSearch().then((res) => {
      console.log(`[TravelportProvider] searchFlights completed in ${Date.now() - startTime}ms for ${criteria.from}->${criteria.to} (${criteria.date})`);
      return res;
    });
    this.inFlightSearches.set(cacheKey, searchPromise);

    try {
      return await searchPromise;
    } finally {
      this.inFlightSearches.delete(cacheKey);
    }
  }

  /**
   * Normalizes Travelport CatalogProductOfferingsResponse into SmartTrip format
   */
  async _normalizeOfferings(responseData) {
    const cpo = responseData?.CatalogProductOfferingsResponse;
    if (!cpo) return [];

    const flightMap = new Map();
    const productMap = new Map();
    const brandMap = new Map();
    const termsMap = new Map();

    if (Array.isArray(cpo.ReferenceList)) {
      for (const refList of cpo.ReferenceList) {
        if (refList['@type'] === 'ReferenceListFlight' && Array.isArray(refList.Flight)) {
          for (const flight of refList.Flight) flightMap.set(flight.id, flight);
        } else if (refList['@type'] === 'ReferenceListProduct' && Array.isArray(refList.Product)) {
          for (const product of refList.Product) productMap.set(product.id, product);
        } else if (refList['@type'] === 'ReferenceListBrand' && Array.isArray(refList.Brand)) {
          for (const brand of refList.Brand) brandMap.set(brand.id, brand);
        } else if (refList['@type'] === 'ReferenceListTermsAndConditions' && Array.isArray(refList.TermsAndConditions)) {
          for (const terms of refList.TermsAndConditions) termsMap.set(terms.id, terms);
        }
      }
    }

    const offerings = cpo.CatalogProductOfferings?.CatalogProductOffering || [];
    const normalizedFlights = [];

    for (const offering of offerings) {
      const brandOptions = offering.ProductBrandOptions || [];
      for (let optIdx = 0; optIdx < brandOptions.length; optIdx++) {
        const brandOpt = brandOptions[optIdx];
        const flightRefs = brandOpt.flightRefs || [];
        if (flightRefs.length === 0) continue;

        const firstFlight = flightMap.get(flightRefs[0]);
        const lastFlight = flightMap.get(flightRefs[flightRefs.length - 1]);
        if (!firstFlight) continue;

        const carrierCode = firstFlight.carrier || 'AI';
        const carrierName = AIRLINE_NAMES[carrierCode] || carrierCode;
        const flightNumber = `${carrierCode} ${firstFlight.number || ''}`.trim();

        const depDate = firstFlight.Departure?.date;
        const depTime = firstFlight.Departure?.time;
        const arrDate = (lastFlight || firstFlight).Arrival?.date;
        const arrTime = (lastFlight || firstFlight).Arrival?.time;

        const depAirport = firstFlight.Departure?.location || 'DEL';
        const arrAirport = (lastFlight || firstFlight).Arrival?.location || 'BOM';
        const departureDateTime = depDate && depTime
          ? formatFlightIsoTimestamp(depDate, depTime, depAirport)
          : formatFlightIsoTimestamp(new Date(), undefined, depAirport);
        const arrivalDateTime = arrDate && arrTime
          ? formatFlightIsoTimestamp(arrDate, arrTime, arrAirport)
          : departureDateTime;

        // Build genuinely available fareOptions from ProductBrandOffering
        const productBrandOfferings = brandOpt.ProductBrandOffering || [];
        const fareOptions = [];
        const seenBrandIds = new Set();

        for (let pIdx = 0; pIdx < productBrandOfferings.length; pIdx++) {
          const pbo = productBrandOfferings[pIdx];
          const brandRef = pbo.Brand?.BrandRef;
          const brand = brandMap.get(brandRef);
          const termsRef = pbo.TermsAndConditions?.termsAndConditionsRef;
          const terms = termsMap.get(termsRef);

          const priceInfo = pbo.BestCombinablePrice || {};
          const farePrice = parseFloat(priceInfo.TotalPrice || priceInfo.Base || 0);
          const fareCurrency = priceInfo.CurrencyCode?.value || 'INR';

          const rawFareId = brandRef || brand?.id || `fare_${pIdx}`;
          if (seenBrandIds.has(rawFareId)) continue;
          seenBrandIds.add(rawFareId);

          const fareName = brand?.name || (pIdx === 0 ? 'Standard' : `Option ${pIdx + 1}`);

          // Baggage extraction from TermsAndConditions
          let checkInBaggage = '15kg';
          let cabinBaggage = '7kg';
          if (terms?.BaggageAllowance && Array.isArray(terms.BaggageAllowance)) {
            for (const bag of terms.BaggageAllowance) {
              if (bag.baggageType === 'FirstCheckedBag' && bag.BaggageItem?.[0]?.Measurement?.[0]) {
                const m = bag.BaggageItem[0].Measurement[0];
                checkInBaggage = `${m.value}${m.unit === 'Kilograms' ? 'kg' : ' ' + m.unit}`;
              } else if (bag.baggageType === 'CarryOn' && bag.BaggageItem?.[0]?.Measurement?.[0]) {
                const m = bag.BaggageItem[0].Measurement[0];
                cabinBaggage = `${m.value}${m.unit === 'Kilograms' ? 'kg' : ' ' + m.unit}`;
              }
            }
          }

          // Cancellation and Change fees from BrandAttribute
          let cancellationFee = 'Check rules';
          let dateChangeFee = 'Check rules';
          if (brand?.BrandAttribute && Array.isArray(brand.BrandAttribute)) {
            for (const attr of brand.BrandAttribute) {
              if (attr.classification === 'Refund') {
                cancellationFee = attr.inclusion === 'Included' ? 'Refundable' : (attr.inclusion === 'Chargeable' ? 'Chargeable' : 'Non-refundable');
              } else if (attr.classification === 'Rebooking') {
                dateChangeFee = attr.inclusion === 'Included' ? 'Free change' : (attr.inclusion === 'Chargeable' ? 'Chargeable' : 'Non-changeable');
              }
            }
          }

          fareOptions.push({
            id: rawFareId,
            name: fareName,
            price: farePrice,
            currency: fareCurrency,
            cabinBaggage,
            checkInBaggage,
            cancellationFee,
            dateChangeFee,
            source: 'Live',
            isLive: true
          });
        }

        if (fareOptions.length === 0) {
          fareOptions.push({
            id: 'standard',
            name: 'Standard',
            price: 0,
            currency: 'INR',
            cabinBaggage: '7kg',
            checkInBaggage: '15kg',
            cancellationFee: 'Check rules',
            dateChangeFee: 'Check rules',
            source: 'Live',
            isLive: true
          });
        }

        fareOptions.sort((a, b) => a.price - b.price);
        
        // Product Requirement: Display at most THREE genuine fare choices per flight
        // (cheapest eligible, next eligible, most flexible eligible).
        // Never synthesize premium tiers or add arbitrary amounts to base fare.
        const cappedFareOptions = fareOptions.slice(0, 3);
        const primaryFare = cappedFareOptions[0];

        const depLoc = firstFlight.Departure?.location || offering.Departure || 'DEP';
        const arrLoc = (lastFlight || firstFlight).Arrival?.location || offering.Arrival || 'ARR';
        const depDateKey = departureDateTime ? departureDateTime.split('T')[0].replace(/-/g, '') : '';
        const flightId = `tp_${depLoc}_${arrLoc}_${depDateKey}_${offering.id}_${optIdx}`;

        const parseTpDuration = (durStr) => {
          if (!durStr) return null;
          if (durStr.startsWith('PT')) {
            const h = durStr.match(/(\d+)H/)?.[1] || '0';
            const m = durStr.match(/(\d+)M/)?.[1] || '0';
            return `${h}h ${m}m`;
          }
          return durStr;
        };

        const segments = flightRefs.map((ref, sIdx) => {
          const seg = flightMap.get(ref);
          if (!seg) return null;
          const segCarrier = seg.carrier || carrierCode;
          const segDep = seg.Departure?.date && seg.Departure?.time
            ? formatFlightIsoTimestamp(seg.Departure.date, seg.Departure.time, seg.Departure.location || depLoc)
            : departureDateTime;
          const segArr = seg.Arrival?.date && seg.Arrival?.time
            ? formatFlightIsoTimestamp(seg.Arrival.date, seg.Arrival.time, seg.Arrival.location || arrLoc)
            : arrivalDateTime;
          let layoverNote = sIdx === flightRefs.length - 1 ? (flightRefs.length > 1 ? 'Final leg' : 'Non-stop') : null;
          if (sIdx < flightRefs.length - 1) {
            const nextSeg = flightMap.get(flightRefs[sIdx + 1]);
            const nextDepIso = nextSeg?.Departure?.date && nextSeg?.Departure?.time
              ? formatFlightIsoTimestamp(nextSeg.Departure.date, nextSeg.Departure.time, nextSeg.Departure.location || seg.Arrival?.location)
              : null;
            if (nextDepIso && segArr) {
              const layMins = Math.max(0, Math.round((new Date(nextDepIso) - new Date(segArr)) / 60000));
              if (layMins > 0) {
                const lh = Math.floor(layMins / 60);
                const lm = layMins % 60;
                layoverNote = `${lh}h ${lm}m layover at ${seg.Arrival?.location || ''}`.trim();
              }
            }
          }
          return {
            index: sIdx + 1,
            airline: AIRLINE_NAMES[segCarrier] || segCarrier,
            airlineCode: segCarrier,
            flightNumber: `${segCarrier} ${seg.number || ''}`.trim(),
            departureAirport: seg.Departure?.location || depLoc,
            departureTime: segDep,
            arrivalAirport: seg.Arrival?.location || arrLoc,
            arrivalTime: segArr,
            duration: parseTpDuration(seg.duration) || '--',
            layoverNote,
          };
        }).filter(Boolean);

        const totalMinutes = Math.round((new Date(arrivalDateTime) - new Date(departureDateTime)) / 60000);
        const duration = Number.isFinite(totalMinutes) && totalMinutes > 0
          ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`
          : (parseTpDuration(firstFlight.duration) || '2h 15m');

        const stopoverAirport = flightRefs.length > 1 ? (firstFlight.Arrival?.location || null) : null;

        const flightObj = {
          id: flightId,
          offeringId: offering.id,
          source: 'Live',
          providerSource: 'travelport',
          isLive: true,
          airline: carrierName,
          airlineCode: carrierCode,
          airlineLogoUrl: null, // Neutral, authentic fallback resolved by AirlineLogo
          flightNumber,
          departureAirport: depLoc,
          departureCity: depLoc,
          arrivalAirport: arrLoc,
          arrivalCity: arrLoc,
          stopoverAirport,
          stopoverCity: stopoverAirport,
          stopoverAirportName: null,
          segments,
          departureTime: departureDateTime,
          arrivalTime: arrivalDateTime,
          duration,
          stops: Math.max(0, flightRefs.length - 1),
          cabinClass: 'ECONOMY',
          availableSeats: 9,
          price: primaryFare.price,
          currency: primaryFare.currency,
          baggage: primaryFare.checkInBaggage,
          cabinBaggageKg: 7,
          checkInBaggageKg: 15,
          fareOptions: cappedFareOptions
        };

        this.offeringsCache.set(flightId, flightObj);
        if (optIdx === 0) {
          this.offeringsCache.set(`tp_${depLoc}_${arrLoc}_${depDateKey}_${offering.id}`, flightObj);
          // Legacy offering fallback
          this.offeringsCache.set(`tp_${offering.id}`, flightObj);
        }
        normalizedFlights.push(flightObj);
      }
    }

    // Enrich city names from Airport master data
    if (normalizedFlights.length > 0) {
      try {
        const codes = [...new Set(normalizedFlights.flatMap(f => [
          f.departureAirport,
          f.arrivalAirport,
          f.stopoverAirport,
          ...(f.segments || []).flatMap(s => [s.departureAirport, s.arrivalAirport]),
        ]).filter(Boolean))];
        const airports = await prisma.airport.findMany({
          where: { iataCode: { in: codes } },
          select: { iataCode: true, city: true, name: true, countryCode: true }
        });
        const byCode = new Map(airports.map(a => [a.iataCode, a]));
        for (const f of normalizedFlights) {
          const dep = byCode.get(f.departureAirport);
          const arr = byCode.get(f.arrivalAirport);
          const stop = f.stopoverAirport ? byCode.get(f.stopoverAirport) : null;
          if (dep) { f.departureCity = dep.city || dep.name; f.departureAirportName = dep.name; }
          if (arr) { f.arrivalCity = arr.city || arr.name; f.arrivalAirportName = arr.name; }
          if (stop) { f.stopoverCity = stop.city || f.stopoverAirport; f.stopoverAirportName = stop.name; }
          if (Array.isArray(f.segments)) {
            for (const seg of f.segments) {
              const sDep = byCode.get(seg.departureAirport);
              const sArr = byCode.get(seg.arrivalAirport);
              if (sDep) { seg.departureCity = sDep.city || seg.departureAirport; seg.departureAirportName = sDep.name; }
              if (sArr) { seg.arrivalCity = sArr.city || seg.arrivalAirport; seg.arrivalAirportName = sArr.name; }
            }
          }
        }
      } catch (err) {
        // Non-blocking enrichment failure
      }
    }

    return normalizedFlights;
  }

  async getFlightById(id) {
    if (!id || typeof id !== 'string') {
      throw new Error('Flight ID is required');
    }

    const cleanId = id.trim();
    if (this.offeringsCache.has(cleanId)) {
      return this.offeringsCache.get(cleanId);
    }

    const notFoundErr = new Error('Flight offer not found or expired. Please search again.');
    notFoundErr.statusCode = 404;
    throw markProviderError(notFoundErr, 'client');
  }

  /**
   * Retrieve 7-day fare calendar around the target date with cache reuse,
   * bounded concurrency (max 3 parallel), and per-date isolation
   */
  async getFareCalendar(criteria) {
    if (!criteria.from || !criteria.to || !criteria.date) {
      throw new Error('Missing required search criteria for calendar: from, to, date');
    }

    const passengerCount = Math.max(1, Number(criteria.adults || criteria.passengers || 1));
    const cabin = (criteria.cabinClass || 'ECONOMY').toUpperCase();
    const calCacheKey = `cal_${criteria.from.toUpperCase()}_${criteria.to.toUpperCase()}_${criteria.date}_${passengerCount}_${cabin}`;

    const cachedCal = this.calendarCache.get(calCacheKey);
    if (cachedCal && cachedCal.expiresAt > Date.now()) {
      return cachedCal.data;
    }

    // Deduplicate identical in-flight calendar requests to prevent redundant upstream requests
    if (this.inFlightCalendars.has(calCacheKey)) {
      return this.inFlightCalendars.get(calCacheKey);
    }

    const executeCalendar = async () => {
      const [y, m, dayNum] = criteria.date.split('-').map(Number);
      const dates = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(Date.UTC(y, m - 1, dayNum + i, 0, 0, 0));
        dates.push(d.toISOString().split('T')[0]);
      }

      const todayStr = new Date().toISOString().slice(0, 10);
      const calendarResults = new Map();
      const pendingDates = [];

      // Step 1: Check dailyFareCache and searchCache for any dates already fetched
      for (const dateStr of dates) {
        const dailyKey = `${criteria.from.toUpperCase()}_${criteria.to.toUpperCase()}_${dateStr}_${passengerCount}_${cabin}`;
        const dailyCached = this.dailyFareCache.get(dailyKey);
        if (dailyCached && dailyCached.expiresAt > Date.now()) {
          calendarResults.set(dateStr, { ...dailyCached.data });
          continue;
        }

        // Past dates or same-day (unsupported by GDS pre-production) can be settled immediately
        if (dateStr < todayStr) {
          const pastEntry = {
            date: dateStr,
            price: null,
            isLive: true,
            source: 'Live',
            status: 'no_flights'
          };
          calendarResults.set(dateStr, pastEntry);
          this.dailyFareCache.set(dailyKey, { data: pastEntry, expiresAt: Date.now() + 10 * 60 * 1000 });
          continue;
        }

        if (dateStr === todayStr) {
          const sameDayEntry = {
            date: dateStr,
            price: null,
            isLive: true,
            source: 'Live',
            status: 'error',
            message: 'Same-day live search not supported by pre-production GDS host'
          };
          calendarResults.set(dateStr, sameDayEntry);
          this.dailyFareCache.set(dailyKey, { data: sameDayEntry, expiresAt: Date.now() + 10 * 60 * 1000 });
          continue;
        }

        const searchKey = `${criteria.from.toUpperCase()}_${criteria.to.toUpperCase()}_${dateStr}_${passengerCount}_${cabin}`;
        const cached = this.searchCache.get(searchKey);
        if (cached && cached.expiresAt > Date.now() && Array.isArray(cached.data)) {
          const validPrices = cached.data.map(f => f.price).filter(p => typeof p === 'number' && p > 0);
          const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : null;
          const entry = {
            date: dateStr,
            price: minPrice,
            isLive: true,
            source: 'Live',
            status: minPrice !== null ? 'available' : 'no_flights'
          };
          calendarResults.set(dateStr, entry);
          this.dailyFareCache.set(dailyKey, { data: entry, expiresAt: Date.now() + 10 * 60 * 1000 });
        } else {
          pendingDates.push(dateStr);
        }
      }

      // Step 2: Query remaining dates with bounded concurrency (max 3 at a time)
      const CONCURRENCY_LIMIT = 3;
      for (let i = 0; i < pendingDates.length; i += CONCURRENCY_LIMIT) {
        const batch = pendingDates.slice(i, i + CONCURRENCY_LIMIT);
        await Promise.all(batch.map(async (dateStr) => {
          const dailyKey = `${criteria.from.toUpperCase()}_${criteria.to.toUpperCase()}_${dateStr}_${passengerCount}_${cabin}`;
          try {
            const flights = await this.searchFlights({
              ...criteria,
              date: dateStr,
              adults: passengerCount,
              cabinClass: cabin
            });
            if (Array.isArray(flights) && flights.length > 0) {
              const validPrices = flights.map(f => f.price).filter(p => typeof p === 'number' && p > 0);
              const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : null;
              const entry = {
                date: dateStr,
                price: minPrice,
                isLive: true,
                source: 'Live',
                status: minPrice !== null ? 'available' : 'no_flights'
              };
              calendarResults.set(dateStr, entry);
              this.dailyFareCache.set(dailyKey, { data: entry, expiresAt: Date.now() + 10 * 60 * 1000 });
            } else {
              const entry = {
                date: dateStr,
                price: null,
                isLive: true,
                source: 'Live',
                status: 'no_flights'
              };
              calendarResults.set(dateStr, entry);
              this.dailyFareCache.set(dailyKey, { data: entry, expiresAt: Date.now() + 10 * 60 * 1000 });
            }
          } catch (e) {
            console.warn(`[TravelportProvider] Calendar date query error for ${dateStr}:`, e.message);
            const errEntry = {
              date: dateStr,
              price: null,
              isLive: true,
              source: 'Live',
              status: 'error'
            };
            calendarResults.set(dateStr, errEntry);
            this.dailyFareCache.set(dailyKey, { data: errEntry, expiresAt: Date.now() + 2 * 60 * 1000 });
          }
        }));
      }

      const finalResults = dates.map(d => calendarResults.get(d) || {
        date: d,
        price: null,
        isLive: true,
        source: 'Live',
        status: 'no_flights'
      });

      // Store in calendarCache (5 min TTL)
      this.calendarCache.set(calCacheKey, {
        data: finalResults,
        expiresAt: Date.now() + 5 * 60 * 1000
      });

      return finalResults;
    };

    const startTime = Date.now();
    const calPromise = executeCalendar().then((res) => {
      console.log(`[TravelportProvider] getFareCalendar completed in ${Date.now() - startTime}ms for ${criteria.from}->${criteria.to} (${criteria.date})`);
      return res;
    });
    this.inFlightCalendars.set(calCacheKey, calPromise);

    try {
      return await calPromise;
    } finally {
      this.inFlightCalendars.delete(calCacheKey);
    }
  }
}
