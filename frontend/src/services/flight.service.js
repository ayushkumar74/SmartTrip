import api from './api';

const normalizeCabinClass = (value) => {
  const normalized = String(value || '').trim().toUpperCase();

  const aliases = {
    ECONOMY: 'ECONOMY',
    'PREMIUM ECONOMY': 'PREMIUM_ECONOMY',
    PREMIUM_ECONOMY: 'PREMIUM_ECONOMY',
    BUSINESS: 'BUSINESS',
    FIRST: 'FIRST',
  };

  return aliases[normalized] || normalized || 'ECONOMY';
};

// In-flight request deduplication map to prevent redundant concurrent network calls
const inFlightRequests = new Map();

function executeDeduplicated(key, fetcher, signal) {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }

  let inFlight = inFlightRequests.get(key);
  if (!inFlight) {
    inFlight = fetcher().finally(() => {
      inFlightRequests.delete(key);
    });
    inFlightRequests.set(key, inFlight);
  }

  if (!signal) {
    return inFlight;
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    inFlight
      .then(resolve, reject)
      .finally(() => {
        signal.removeEventListener('abort', onAbort);
      });
  });
}

export const flightService = {
  /**
   * Search flights using the SmartTrip backend.
   * Deduplicates identical in-flight requests.
   */
  searchFlights: async (criteria = {}, requestOptions = {}) => {
    const params = new URLSearchParams();

    if (criteria.from) {
      params.append('from', String(criteria.from).trim().toUpperCase());
    }

    if (criteria.to) {
      params.append('to', String(criteria.to).trim().toUpperCase());
    }

    if (criteria.date) {
      params.append('date', criteria.date);
    }

    if (criteria.returnDate) {
      params.append('returnDate', criteria.returnDate);
    }

    const cabinClass = normalizeCabinClass(
      criteria.cabinClass || criteria.class
    );

    if (cabinClass) {
      params.append('cabinClass', cabinClass);
    }

    if (criteria.adults !== undefined) {
      params.append('adults', String(criteria.adults));
    }

    if (criteria.passengers !== undefined) {
      params.append('passengers', String(criteria.passengers));
    }

    if (criteria.children !== undefined) {
      params.append('children', String(criteria.children));
    }

    if (criteria.infants !== undefined) {
      params.append('infants', String(criteria.infants));
    }

    if (criteria.childAges) {
      const childAges = Array.isArray(criteria.childAges)
        ? criteria.childAges.join(',')
        : String(criteria.childAges);

      params.append('childAges', childAges);
    }

    if (criteria.sortBy) {
      params.append('sortBy', criteria.sortBy);
    }

    if (criteria.sortOrder) {
      params.append('sortOrder', criteria.sortOrder);
    }

    if (criteria.source) {
      params.append('source', criteria.source);
    }

    const requestKey = `search_${params.toString()}`;
    return executeDeduplicated(
      requestKey,
      async () => {
        const response = await api.get(`/flights/search?${params.toString()}`);
        return response.data;
      },
      requestOptions.signal
    );
  },

  /**
   * Get authoritative flight details from backend.
   */
  getFlightDetails: async (flightId, requestOptions = {}) => {
    if (!flightId) {
      throw new Error('Flight ID is required');
    }

    const response = await api.get(
      `/flights/${encodeURIComponent(flightId)}`,
      requestOptions
    );

    return response.data;
  },

  /**
   * Get real-time seat occupancy map for a specific flight instance.
   */
  getFlightSeats: async (flightId, requestOptions = {}) => {
    if (!flightId) {
      throw new Error('Flight ID is required');
    }

    const response = await api.get(
      `/flights/${encodeURIComponent(flightId)}/seats`,
      requestOptions
    );

    return response.data;
  },

  /**
   * Get 7-day fare calendar for a route.
   * Deduplicates identical in-flight calendar requests.
   */
  getFareCalendar: async (criteria = {}, requestOptions = {}) => {
    const params = new URLSearchParams();

    if (criteria.from) {
      params.append(
        'from',
        String(criteria.from).trim().toUpperCase()
      );
    }

    if (criteria.to) {
      params.append(
        'to',
        String(criteria.to).trim().toUpperCase()
      );
    }

    if (criteria.date) {
      params.append('date', criteria.date);
    }

    if (criteria.adults !== undefined) {
      params.append('adults', String(criteria.adults));
    }

    if (criteria.cabinClass || criteria.class) {
      params.append(
        'class',
        normalizeCabinClass(
          criteria.cabinClass || criteria.class
        )
      );
    }

      if (criteria.source) {
        params.append('source', criteria.source);
      }

    const requestKey = `cal_${params.toString()}`;
    return executeDeduplicated(
      requestKey,
      async () => {
        const response = await api.get(`/flights/fare-calendar?${params.toString()}`);
        return response.data;
      },
      requestOptions.signal
    );
  },
};