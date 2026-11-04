import fetch from 'node-fetch';
import prisma from '../../config/prisma.js';
import { markProviderError, shouldFallbackToDatabase } from '../../utils/providerFallback.js';

// ─── IN-MEMORY AIRPORT SEARCH CACHE & DB LOOKUP CACHE ─────────────────────────
const airportSearchCache = new Map();
const AIRPORT_CACHE_TTL = 10 * 60 * 1000; // 10 minutes
const AIRPORT_CACHE_MAX_ENTRIES = 300;

const citySearchCache = new Map();
const CITY_CACHE_TTL = 10 * 60 * 1000; // 10 minutes
const CITY_CACHE_MAX_ENTRIES = 300;

function getCachedAirportSearch(query) {
  const key = String(query || '').trim().toLowerCase();
  const entry = airportSearchCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    airportSearchCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedAirportSearch(query, data) {
  const key = String(query || '').trim().toLowerCase();
  if (airportSearchCache.size >= AIRPORT_CACHE_MAX_ENTRIES) {
    const oldestKey = airportSearchCache.keys().next().value;
    if (oldestKey) airportSearchCache.delete(oldestKey);
  }
  airportSearchCache.set(key, {
    data,
    expiresAt: Date.now() + AIRPORT_CACHE_TTL,
  });
}

let cachedAllDbAirports = null;
let cachedAllDbAirportsExpiresAt = 0;
const DB_AIRPORTS_CACHE_TTL = 15 * 60 * 1000; // 15 minutes

async function getAllDbAirportsLookup() {
  const now = Date.now();
  if (cachedAllDbAirports && now < cachedAllDbAirportsExpiresAt) {
    return cachedAllDbAirports;
  }
  const allDbAirports = await prisma.airport.findMany();
  const byIata = new Map();
  const byCityOrName = new Map();
  for (const a of allDbAirports) {
    if (a.iataCode) byIata.set(a.iataCode.toUpperCase(), a);
    if (a.city) byCityOrName.set(a.city.toLowerCase(), a);
    if (a.name) byCityOrName.set(a.name.toLowerCase(), a);
  }
  cachedAllDbAirports = { byIata, byCityOrName };
  cachedAllDbAirportsExpiresAt = now + DB_AIRPORTS_CACHE_TTL;
  return cachedAllDbAirports;
}

/**
 * Determines whether Google APIs are configured and available.
 */
const isGoogleConfigured = () => {
  return !!(process.env.GOOGLE_MAPS_API_KEY);
};

const classifyGoogleError = (error) => markProviderError(error, 'runtime');

/**
 * Computes relevance ranking for an airport candidate with India-first boost.
 */
function scoreAirport(a, query) {
  const q = String(query || '').trim().toUpperCase();
  const iata = String(a.iataCode || '').toUpperCase();
  const city = String(a.city || '').toUpperCase();
  const name = String(a.displayName || a.name || '').toUpperCase();
  const address = String(a.address || '').toUpperCase();
  const isIndia = a.countryCode === 'IN' ||
                  String(a.country || '').toUpperCase() === 'INDIA' ||
                  /\bINDIA\b/i.test(address);

  let baseScore = 0;

  if (iata === q) {
    baseScore = 1000;
  } else if (city === q) {
    baseScore = 900;
  } else if (iata && iata.startsWith(q)) {
    baseScore = 800;
  } else if (city && city.startsWith(q)) {
    baseScore = 700;
  } else if (city && city.split(/\s+/).some(w => w.startsWith(q))) {
    baseScore = 650;
  } else if (name && name.startsWith(q)) {
    baseScore = 600;
  } else if (name && name.split(/\s+/).some(w => w.startsWith(q))) {
    baseScore = 500;
  } else if (city && city.includes(q)) {
    baseScore = 300;
  } else if (name && name.includes(q)) {
    baseScore = 200;
  } else {
    baseScore = 100;
  }

  const indiaBoost = isIndia ? 150 : 0;
  const lengthPenalty = Math.min((city || name).length, 30);

  return baseScore + indiaBoost - lengthPenalty;
}

export const placesService = {
  /**
   * Search for places / destinations.
   * - If GOOGLE_MAPS_API_KEY is set  → Google Places Autocomplete (Text Search)
   * - Otherwise                       → DB fallback (Destination + Airport tables)
   */
  async searchPlaces(query, type = 'all') {
    const cleanQuery = (query || '').trim();

    if (!cleanQuery) {
      return await this._dbFallbackSearch('', type);
    }

    if (cleanQuery.length < 2) {
      return { results: [], source: 'empty' };
    }

    if (type === 'airport') {
      return await this._searchAirportsUnified(cleanQuery);
    }

    if (type === 'city') {
      return await this._searchCitiesUnified(cleanQuery);
    }

    if (isGoogleConfigured()) {
      try {
        const googleRes = await this._googlePlacesSearch(cleanQuery, type);
        if (googleRes.results && googleRes.results.length > 0) {
          return googleRes;
        }
        return await this._dbFallbackSearch(cleanQuery, type);
      } catch (error) {
        const classified = classifyGoogleError(error);
        if (!shouldFallbackToDatabase(classified)) throw classified;
        console.warn('[Places Provider Fallback] Google search failed; using database provider');
        return this._dbFallbackSearch(cleanQuery, type);
      }
    }

    return await this._dbFallbackSearch(cleanQuery, type);
  },

  /**
   * Get details for a specific place.
   * - If GOOGLE_MAPS_API_KEY is set and placeId starts with 'ChIJ...' → Google Places Details
   * - If placeId starts with 'db_'                                    → DB lookup
   */
  async getPlaceDetails(placeId) {
    if (isGoogleConfigured() && !placeId.startsWith('db_')) {
      try {
        return await this._googlePlaceDetails(placeId);
      } catch (error) {
        const classified = classifyGoogleError(error);
        if (!shouldFallbackToDatabase(classified)) throw classified;
        console.warn('[Places Provider Fallback] Google details failed; using database provider');
        return this._dbPlaceDetails(placeId);
      }
    }
    return await this._dbPlaceDetails(placeId);
  },

  /**
   * Compute a route between two places.
   * - If GOOGLE_MAPS_API_KEY is set → Google Routes API
   * - Otherwise                      → Static fallback with estimated info
   */
  async getRoute(origin, destination, mode = 'DRIVE') {
    if (process.env.GOOGLE_ROUTES_API_KEY) {
      try {
        return await this._googleRoute(origin, destination, mode);
      } catch (error) {
        const classified = classifyGoogleError(error);
        if (!shouldFallbackToDatabase(classified)) throw classified;
        console.warn('[Places Provider Fallback] Google route failed; using static fallback');
        return this._fallbackRoute(origin, destination, mode);
      }
    }
    return this._fallbackRoute(origin, destination, mode);
  },

  /**
   * India-first airport search unifying Google Places and Database Airport catalog.
   * Ensures authoritative IATA codes, cities, and countries are always present.
   */
  async _searchAirportsUnified(query) {
    const q = (query || '').trim();
    if (!q || q.length < 2) {
      return { results: [], source: 'empty' };
    }

    // 0. Instant in-memory query cache check
    const cached = getCachedAirportSearch(q);
    if (cached) {
      return cached;
    }

    const queryLower = q.toLowerCase();

    // 1. Fetch matching airports from DB
    const dbAirports = await prisma.airport.findMany({
      where: {
        OR: [
          { iataCode: { contains: queryLower, mode: 'insensitive' } },
          { name: { contains: queryLower, mode: 'insensitive' } },
          { city: { contains: queryLower, mode: 'insensitive' } },
          { country: { contains: queryLower, mode: 'insensitive' } },
        ],
      },
      take: 25,
    });

    const candidateMap = new Map();

    for (const a of dbAirports) {
      const key = (a.iataCode || a.id).toUpperCase();
      candidateMap.set(key, {
        id: `db_airport_${a.id}`,
        name: `${a.name} (${a.iataCode})`,
        displayName: a.name,
        address: `${a.city}, ${a.country}`,
        city: a.city,
        country: a.country,
        countryCode: a.countryCode,
        location: { lat: a.latitude, lng: a.longitude },
        types: ['airport'],
        iataCode: a.iataCode,
        photo: null,
        source: 'database',
      });
    }

    // 2. Query Google Places if configured to enrich and discover live places
    if (isGoogleConfigured()) {
      try {
        const googleRes = await this._googlePlacesSearch(q, 'airport');
        if (googleRes.results && googleRes.results.length > 0) {
          // Use cached DB airport maps instead of full table scan on every request
          const { byIata, byCityOrName } = await getAllDbAirportsLookup();

          for (const p of googleRes.results) {
            const name = p.name || '';
            const address = p.address || '';
            const iataMatch = name.match(/\(([A-Z]{3})\)/)?.[1] || address.match(/\(([A-Z]{3})\)/)?.[1];

            let matchedDb = null;
            if (iataMatch && byIata.has(iataMatch.toUpperCase())) {
              matchedDb = byIata.get(iataMatch.toUpperCase());
            } else {
              const addrParts = address.split(',').map(s => s.trim().toLowerCase());
              for (const part of addrParts) {
                if (byCityOrName.has(part)) {
                  matchedDb = byCityOrName.get(part);
                  break;
                }
              }
            }

            const iataCode = matchedDb?.iataCode || iataMatch || null;
            const key = iataCode ? iataCode.toUpperCase() : `google_${p.id}`;

            if (candidateMap.has(key)) {
              const existing = candidateMap.get(key);
              if (!existing.photo && p.photo) existing.photo = p.photo;
            } else {
              const addrParts = address.split(',').map(s => s.trim());
              candidateMap.set(key, {
                id: p.id,
                name: iataCode ? `${name} (${iataCode})` : name,
                displayName: name,
                address: address,
                city: matchedDb?.city || addrParts[0] || '',
                country: matchedDb?.country || addrParts[addrParts.length - 1] || '',
                countryCode: matchedDb?.countryCode || (/\bIndia\b/i.test(address) ? 'IN' : ''),
                location: p.location || { lat: null, lng: null },
                types: p.types || ['airport'],
                iataCode: iataCode,
                photo: p.photo || null,
                source: 'google',
              });
            }
          }
        }
      } catch (err) {
        console.warn('[Places Airport Search] Google Places query failed, proceeding with DB results:', err.message);
      }
    }

    // 3. Score and rank candidates using India-first relevance algorithm
    const scored = Array.from(candidateMap.values()).map(item => ({
      ...item,
      _score: scoreAirport(item, q),
    }));

    scored.sort((a, b) => b._score - a._score);

    const finalResults = scored.slice(0, 15).map(({ _score, ...rest }) => rest);
    const response = {
      results: finalResults,
      source: isGoogleConfigured() ? 'google_enriched' : 'database',
    };

    // Store in query cache for instant responses on repeat searches
    setCachedAirportSearch(q, response);
    return response;
  },

  /**
   * Unified destination & city search for hotel bookings.
   * Prioritizes actual cities and localities over retail shops and unrelated businesses.
   */
  async _searchCitiesUnified(query) {
    const q = (query || '').trim();
    if (!q || q.length < 2) {
      return { results: [], source: 'empty' };
    }

    const key = `city:${q.toLowerCase()}`;
    const cached = citySearchCache.get(key);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }

    // 1. Fetch DB candidates from destinations, airport cities, and hotel cities
    const dbFallback = await this._dbFallbackSearch(q, 'city');
    const dbResults = dbFallback?.results || [];

    // 2. Fetch Google Autocomplete candidates if configured
    let googleResults = [];
    if (isGoogleConfigured()) {
      try {
        const gRes = await this._googlePlacesAutocomplete(q, 'city');
        googleResults = gRes?.results || [];
      } catch (err) {
        console.warn('[Places] Google autocomplete failed, using database:', err.message);
      }
    }

    // 3. Merge & Deduplicate candidates by normalized city name
    const candidateMap = new Map();

    const scoreCity = (item) => {
      const name = (item.name || '').toUpperCase();
      const addr = (item.address || item.displayName || '').toUpperCase();
      const qUpper = q.toUpperCase();
      let score = 0;
      if (name === qUpper) score += 1000;
      else if (name.startsWith(qUpper)) score += 800;
      else if (name.split(/\s+/).some(w => w.startsWith(qUpper))) score += 700;
      else if (addr.includes(qUpper)) score += 500;
      else score += 100;

      // Boost India destinations
      if (addr.includes('INDIA') || item.country === 'India' || item.countryCode === 'IN') {
        score += 150;
      }
      // Boost if it's a known SmartTrip destination or hotel city
      if (item.source === 'database') {
        score += 100;
      }
      return score;
    };

    // Add DB results first
    for (const item of dbResults) {
      const cityKey = (item.name || '').toLowerCase().trim();
      if (!candidateMap.has(cityKey)) {
        candidateMap.set(cityKey, item);
      }
    }

    // Merge Google results
    for (const item of googleResults) {
      const cityKey = (item.name || '').toLowerCase().trim();
      if (candidateMap.has(cityKey)) {
        const existing = candidateMap.get(cityKey);
        if (!existing.displayName && item.displayName) existing.displayName = item.displayName;
        if (item.address && item.address.length > (existing.address || '').length) existing.address = item.address;
      } else {
        candidateMap.set(cityKey, item);
      }
    }

    const scored = Array.from(candidateMap.values())
      .map(item => ({ ...item, _score: scoreCity(item) }))
      .sort((a, b) => b._score - a._score);

    const finalResults = scored.slice(0, 10).map(({ _score, ...rest }) => rest);
    const response = {
      results: finalResults,
      source: googleResults.length > 0 ? 'google_enriched' : 'database',
    };

    if (citySearchCache.size >= CITY_CACHE_MAX_ENTRIES) {
      const oldest = citySearchCache.keys().next().value;
      if (oldest) citySearchCache.delete(oldest);
    }
    citySearchCache.set(key, { data: response, expiresAt: Date.now() + CITY_CACHE_TTL });
    return response;
  },

  async _googlePlacesAutocomplete(query, type = 'city') {
    const endpoint = 'https://places.googleapis.com/v1/places:autocomplete';

    const body = {
      input: query,
      includedPrimaryTypes: ['locality', 'administrative_area_level_1', 'administrative_area_level_2', 'administrative_area_level_3'],
      locationBias: {
        rectangle: {
          low: { latitude: 6.75, longitude: 68.16 },
          high: { latitude: 35.5, longitude: 97.4 },
        },
      },
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY,
      },
      body: JSON.stringify(body),
      timeout: 1800,
    });

    if (!res.ok) {
      const err = await res.text();
      throw markProviderError(new Error(`Google Places Autocomplete API error (${res.status}): ${err}`), 'runtime');
    }

    const data = await res.json();
    const suggestions = data.suggestions || [];

    const results = suggestions
      .filter(s => s.placePrediction)
      .map(s => {
        const p = s.placePrediction;
        const fullText = p?.text?.text || '';
        const mainText = p?.structuredFormat?.mainText?.text || fullText.split(',')[0].trim();
        const secondaryText = p?.structuredFormat?.secondaryText?.text || '';
        return {
          id: p.placeId || `google_${p.place}`,
          name: mainText,
          displayName: fullText,
          address: fullText,
          city: mainText,
          country: secondaryText.split(',').pop()?.trim() || 'India',
          location: null,
          types: ['locality', 'city'],
          source: 'google',
        };
      });

    return { results, source: 'google' };
  },

  // ─── GOOGLE IMPLEMENTATIONS ──────────────────────────────────────────────

  async _googlePlacesSearch(query, type) {
    const endpoint = 'https://places.googleapis.com/v1/places:searchText';

    const body = {
      textQuery: query,
      maxResultCount: 10,
    };

    // Narrow type if requested and apply India-aware locationBias
    if (type === 'airport') {
      body.textQuery = `${query} airport`;
      body.maxResultCount = 15;
      body.locationBias = {
        rectangle: {
          low: { latitude: 6.75, longitude: 68.16 },
          high: { latitude: 35.5, longitude: 97.4 },
        },
      };
    } else if (type === 'city') {
      body.includedType = 'locality';
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.types,places.photos'
      },
      body: JSON.stringify(body),
      timeout: 1800,
    });

    if (!res.ok) {
      const err = await res.text();
      throw markProviderError(new Error(`Google Places API error (${res.status}): ${err}`), 'runtime');
    }

    const data = await res.json();

    const results = (data.places || []).map(p => ({
      id: p.id,
      name: p.displayName?.text || '',
      address: p.formattedAddress || '',
      location: {
        lat: p.location?.latitude,
        lng: p.location?.longitude,
      },
      types: p.types || [],
      photo: p.photos?.[0]?.name
        ? `https://places.googleapis.com/v1/${p.photos[0].name}/media?maxWidthPx=400&key=${process.env.GOOGLE_MAPS_API_KEY}`
        : null,
      source: 'google',
    }));

    return { results, source: 'google' };
  },

  async _googlePlaceDetails(placeId) {
    const endpoint = `https://places.googleapis.com/v1/places/${placeId}`;

    const res = await fetch(endpoint, {
      headers: {
        'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY,
        'X-Goog-FieldMask': 'id,displayName,formattedAddress,location,types,rating,photos,editorialSummary,websiteUri,nationalPhoneNumber,regularOpeningHours'
      }
    });

    if (!res.ok) {
      const err = await res.text();
      throw markProviderError(new Error(`Google Place Details API error (${res.status}): ${err}`), 'runtime');
    }

    const p = await res.json();

    return {
      id: p.id,
      name: p.displayName?.text || '',
      address: p.formattedAddress || '',
      location: { lat: p.location?.latitude, lng: p.location?.longitude },
      types: p.types || [],
      rating: p.rating,
      description: p.editorialSummary?.text || '',
      website: p.websiteUri,
      phone: p.nationalPhoneNumber,
      openingHours: p.regularOpeningHours?.weekdayDescriptions || [],
      photos: (p.photos || []).slice(0, 5).map(ph =>
        `https://places.googleapis.com/v1/${ph.name}/media?maxWidthPx=800&key=${process.env.GOOGLE_MAPS_API_KEY}`
      ),
      source: 'google',
    };
  },

  async _googleRoute(origin, destination, mode) {
    const endpoint = 'https://routes.googleapis.com/directions/v2:computeRoutes';

    const body = {
      origin: { address: origin },
      destination: { address: destination },
      travelMode: mode,
      computeAlternativeRoutes: false,
      routeModifiers: { avoidTolls: false, avoidHighways: false },
      languageCode: 'en-US',
      units: 'METRIC'
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': process.env.GOOGLE_ROUTES_API_KEY,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.legs.steps.navigationInstruction,routes.legs.duration,routes.legs.distanceMeters,routes.polyline.encodedPolyline'
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const err = await res.text();
      throw markProviderError(new Error(`Google Routes API error (${res.status}): ${err}`), 'runtime');
    }

    const data = await res.json();
    const route = data.routes?.[0];
    if (!route) return this._fallbackRoute(origin, destination, mode);

    return {
      origin,
      destination,
      mode,
      duration: route.duration,          // e.g. "3600s"
      durationText: this._fmtDuration(parseInt(route.duration)),
      distanceMeters: route.distanceMeters,
      distanceText: `${(route.distanceMeters / 1000).toFixed(1)} km`,
      polyline: route.polyline?.encodedPolyline || null,
      source: 'google',
    };
  },

  // ─── DB FALLBACK IMPLEMENTATIONS ────────────────────────────────────────

  async _dbFallbackSearch(query, type) {
    const q = query.toLowerCase();

    const results = [];

    if (type === 'airport' || type === 'all') {
      const airports = await prisma.airport.findMany({
        where: {
          OR: [
            { iataCode: { contains: q, mode: 'insensitive' } },
            { name: { contains: q, mode: 'insensitive' } },
            { city: { contains: q, mode: 'insensitive' } },
            { country: { contains: q, mode: 'insensitive' } },
          ]
        },
        take: type === 'airport' ? 25 : 10,
      });

      // Sort airports using India-first relevance ranking algorithm
      airports.sort((a, b) => scoreAirport(b, query) - scoreAirport(a, query));

      const limitedAirports = airports.slice(0, type === 'airport' ? 15 : 5);

      limitedAirports.forEach(a => results.push({
        id: `db_airport_${a.id}`,
        name: `${a.name} (${a.iataCode})`,
        displayName: a.name,
        address: `${a.city}, ${a.country}`,
        city: a.city,
        country: a.country,
        countryCode: a.countryCode,
        location: { lat: a.latitude, lng: a.longitude },
        types: ['airport'],
        iataCode: a.iataCode,
        photo: null,
        source: 'database',
      }));
    }

    if (type === 'city' || type === 'all') {
      const [destinations, airports, hotels] = await Promise.all([
        prisma.destination.findMany({
          where: {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { country: { contains: q, mode: 'insensitive' } },
              { region: { contains: q, mode: 'insensitive' } },
            ]
          },
          take: 25,
        }),
        prisma.airport.findMany({
          where: {
            OR: [
              { city: { contains: q, mode: 'insensitive' } },
              { name: { contains: q, mode: 'insensitive' } },
              { country: { contains: q, mode: 'insensitive' } },
            ]
          },
          take: 25,
        }),
        prisma.hotel.findMany({
          where: {
            OR: [
              { city: { contains: q, mode: 'insensitive' } },
              { name: { contains: q, mode: 'insensitive' } },
              { address: { contains: q, mode: 'insensitive' } },
              { country: { contains: q, mode: 'insensitive' } },
            ]
          },
          take: 25,
        })
      ]);

      const cityMap = new Map();

      const addCity = (cityName, data) => {
        if (!cityName) return;
        const norm = cityName.toLowerCase().trim();
        if (!cityMap.has(norm)) {
          cityMap.set(norm, {
            id: data.id || `db_city_${encodeURIComponent(cityName)}`,
            name: cityName,
            displayName: data.address || `${cityName}, ${data.country || 'India'}`,
            address: data.address || `${cityName}, ${data.country || 'India'}`,
            location: data.location || { lat: null, lng: null },
            types: ['locality'],
            description: data.description || null,
            imageUrl: data.imageUrl || null,
            photo: data.imageUrl || null,
            country: data.country || '',
            countryCode: data.countryCode || '',
            source: 'database'
          });
        } else {
          const existing = cityMap.get(norm);
          if (data.isDestination) {
            existing.id = data.id;
            existing.name = cityName;
            if (data.address) existing.address = data.address;
            if (data.description) existing.description = data.description;
            if (data.imageUrl) { existing.imageUrl = data.imageUrl; existing.photo = data.imageUrl; }
          }
          if (!existing.imageUrl && data.imageUrl) {
            existing.imageUrl = data.imageUrl;
            existing.photo = data.imageUrl;
          }
          if ((!existing.location || !existing.location.lat) && data.location && data.location.lat) {
            existing.location = data.location;
          }
        }
      };

      for (const d of destinations) {
        addCity(d.name, {
          id: `db_dest_${d.id}`,
          address: `${d.country}${d.region ? `, ${d.region}` : ''}`,
          location: { lat: d.latitude || null, lng: d.longitude || null },
          description: d.description,
          imageUrl: d.imageUrl,
          country: d.country,
          countryCode: d.countryCode,
          isDestination: true,
        });
      }

      for (const a of airports) {
        if (a.city) {
          addCity(a.city, {
            address: `${a.city}, ${a.country}`,
            location: { lat: a.latitude || null, lng: a.longitude || null },
            country: a.country,
            countryCode: a.countryCode,
          });

          if (a.city.toLowerCase() === 'new delhi' && (q.includes('delhi') || 'delhi'.includes(q))) {
            addCity('Delhi', {
              address: `Delhi, ${a.country}`,
              location: { lat: a.latitude || null, lng: a.longitude || null },
              country: a.country,
              countryCode: a.countryCode,
            });
          }
        }
      }

      for (const h of hotels) {
        if (h.city) {
          addCity(h.city, {
            address: `${h.city}, ${h.country}`,
            location: { lat: h.latitude || null, lng: h.longitude || null },
            imageUrl: h.imageUrl,
            country: h.country,
          });
        }
      }

      const score = (cand) => {
        const cName = cand.name.toLowerCase();
        const cCountry = (cand.country || '').toLowerCase();
        const isIndian = (cand.countryCode && cand.countryCode.toUpperCase() === 'IN') ||
                         cCountry === 'india' || cCountry.includes('india');
        let pts = 0;
        if (cName === q) {
          pts = 100;
        } else if (cName.startsWith(q)) {
          pts = 80;
        } else if (cName.split(/\s+/).some(w => w.startsWith(q))) {
          pts = 70;
        } else if (cName.includes(q)) {
          pts = 50;
        } else if (cCountry.includes(q) || (cand.address && cand.address.toLowerCase().includes(q))) {
          pts = 20;
        }
        if (isIndian) pts += 15;
        return pts;
      };

      const sortedCities = Array.from(cityMap.values()).sort((a, b) => score(b) - score(a));
      const limitedCities = sortedCities.slice(0, type === 'city' ? 15 : 5);

      limitedCities.forEach(c => results.push({
        id: c.id,
        name: c.name,
        address: c.address,
        location: c.location,
        types: c.types,
        description: c.description,
        imageUrl: c.imageUrl,
        photo: c.photo,
        source: 'database',
      }));
    }

    return { results, source: 'database' };
  },

  async _dbPlaceDetails(placeId) {
    if (placeId.startsWith('db_dest_')) {
      const realId = placeId.replace('db_dest_', '');
      const d = await prisma.destination.findUnique({
        where: { id: realId },
        include: { attractions: true }
      });
      if (!d) throw new Error('Destination not found');
      return {
        id: placeId,
        name: d.name,
        address: `${d.country}${d.region ? `, ${d.region}` : ''}`,
        location: { lat: d.latitude, lng: d.longitude },
        types: ['locality'],
        description: d.description,
        imageUrl: d.imageUrl,
        photos: d.imageUrl ? [d.imageUrl] : [],
        attractions: d.attractions || [],
        source: 'database',
      };
    }

    if (placeId.startsWith('db_airport_')) {
      const realId = placeId.replace('db_airport_', '');
      const a = await prisma.airport.findUnique({ where: { id: realId } });
      if (!a) throw new Error('Airport not found');
      return {
        id: placeId,
        name: `${a.name} (${a.iataCode})`,
        address: `${a.city}, ${a.country}`,
        location: { lat: a.latitude, lng: a.longitude },
        types: ['airport'],
        iataCode: a.iataCode,
        source: 'database',
      };
    }

    if (placeId.startsWith('db_city_')) {
      const cityName = decodeURIComponent(placeId.replace('db_city_', ''));
      const airport = await prisma.airport.findFirst({
        where: {
          OR: [
            { city: { equals: cityName, mode: 'insensitive' } },
            ...(cityName.toLowerCase() === 'delhi' ? [{ city: { equals: 'New Delhi', mode: 'insensitive' } }] : [])
          ]
        }
      });
      const hotel = !airport ? await prisma.hotel.findFirst({
        where: { city: { equals: cityName, mode: 'insensitive' } }
      }) : null;

      const address = airport ? `${airport.city}, ${airport.country}` : (hotel ? `${hotel.city}, ${hotel.country}` : `${cityName}, India`);
      const location = airport ? { lat: airport.latitude, lng: airport.longitude } : (hotel ? { lat: hotel.latitude, lng: hotel.longitude } : { lat: null, lng: null });

      return {
        id: placeId,
        name: cityName,
        address,
        location,
        types: ['locality'],
        description: null,
        imageUrl: hotel?.imageUrl || null,
        photos: hotel?.imageUrl ? [hotel.imageUrl] : [],
        source: 'database',
      };
    }

    throw new Error('Unknown place ID format');
  },

  _fallbackRoute(origin, destination, mode) {
    return {
      origin,
      destination,
      mode,
      duration: null,
      durationText: 'Duration unavailable (Google Routes API not configured)',
      distanceMeters: null,
      distanceText: 'Distance unavailable',
      polyline: null,
      source: 'fallback',
      note: 'Configure GOOGLE_MAPS_API_KEY for live route data.'
    };
  },

  _fmtDuration(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m} min`;
  }
};
