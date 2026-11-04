/**
 * Aviation Timezone & ISO 8601 Formatting Utilities
 * Standardizes flight departure and arrival timestamps across providers.
 * In aviation, departure and arrival times are scheduled in the airport's local timezone.
 */

// Known timezone offsets for airports
const AIRPORT_OFFSETS = {
  // Indian Airports (IST = UTC+05:30)
  DEL: '+05:30',
  BOM: '+05:30',
  BLR: '+05:30',
  MAA: '+05:30',
  CCU: '+05:30',
  HYD: '+05:30',
  AMD: '+05:30',
  PNQ: '+05:30',
  COK: '+05:30',
  TRV: '+05:30',
  GAU: '+05:30',
  IXB: '+05:30',
  PAT: '+05:30',
  VNS: '+05:30',
  LKO: '+05:30',
  JAI: '+05:30',
  ATQ: '+05:30',
  IXC: '+05:30',
  SXR: '+05:30',
  IXR: '+05:30',
  BBI: '+05:30',
  IMF: '+05:30',
  IXZ: '+05:30',
  GOI: '+05:30',
  // Key International Airports
  DXB: '+04:00',
  SIN: '+08:00',
  BKK: '+07:00',
  LHR: '+00:00',
  CDG: '+01:00',
  FRA: '+01:00',
  JFK: '-04:00',
  SFO: '-07:00',
};

/**
 * Returns the standard UTC offset string (+HH:mm or -HH:mm) for an airport IATA code.
 * @param {string} iataCode 
 * @param {string} [countryCode='IN'] 
 * @returns {string} e.g. '+05:30'
 */
export function getAirportTimezoneOffset(iataCode, countryCode = 'IN') {
  if (iataCode) {
    const code = iataCode.trim().toUpperCase();
    if (AIRPORT_OFFSETS[code]) return AIRPORT_OFFSETS[code];
  }
  if (countryCode && countryCode.toUpperCase() === 'IN') {
    return '+05:30';
  }
  return '+05:30';
}

/**
 * Builds a standardized, valid ISO 8601 timestamp with explicit timezone offset.
 * Format: YYYY-MM-DDTHH:mm:ss±HH:mm
 *
 * @param {string|Date} dateOrDateTime - Date string or Date object
 * @param {string} [timeStr] - Time string (e.g. "07:00:00" or "07:00")
 * @param {string} [airportIata] - Airport IATA code (e.g. "DEL")
 * @param {string} [countryCode='IN'] - Country code
 * @returns {string} Standardized ISO 8601 string
 */
export function formatFlightIsoTimestamp(dateOrDateTime, timeStr, airportIata, countryCode = 'IN') {
  const offset = getAirportTimezoneOffset(airportIata, countryCode);

  // If dateOrDateTime is a Date object (e.g. from Prisma)
  if (dateOrDateTime instanceof Date) {
    const y = dateOrDateTime.getUTCFullYear();
    const m = String(dateOrDateTime.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dateOrDateTime.getUTCDate()).padStart(2, '0');
    const h = String(dateOrDateTime.getUTCHours()).padStart(2, '0');
    const min = String(dateOrDateTime.getUTCMinutes()).padStart(2, '0');
    const s = String(dateOrDateTime.getUTCSeconds()).padStart(2, '0');
    return `${y}-${m}-${d}T${h}:${min}:${s}${offset}`;
  }

  // If a full string is passed that already contains 'T'
  if (typeof dateOrDateTime === 'string' && dateOrDateTime.includes('T')) {
    // Check if it already has an offset (+HH:mm, -HH:mm, or Z)
    const hasOffset = /([+-]\d{2}:\d{2}|Z)$/.test(dateOrDateTime);
    if (hasOffset) {
      // If it ends with 'Z' but was stored with UTC matching local time,
      // replace 'Z' with explicit airport offset
      if (dateOrDateTime.endsWith('Z')) {
        const withoutZ = dateOrDateTime.slice(0, -1).split('.')[0];
        return `${withoutZ}${offset}`;
      }
      return dateOrDateTime;
    }
    // Naked datetime like "2026-10-25T07:00:00"
    const cleaned = dateOrDateTime.split('.')[0];
    return `${cleaned}${offset}`;
  }

  // If dateStr and timeStr are separate strings
  const datePart = typeof dateOrDateTime === 'string' ? dateOrDateTime.trim() : '';
  let timePart = typeof timeStr === 'string' ? timeStr.trim() : '00:00:00';
  if (timePart.length === 5) {
    timePart = `${timePart}:00`;
  }

  return `${datePart}T${timePart}${offset}`;
}

/**
 * Validates that an ISO string is a valid ISO 8601 timestamp with explicit timezone offset.
 * @param {string} isoString 
 * @returns {boolean}
 */
export function isValidFlightIsoString(isoString) {
  if (typeof isoString !== 'string') return false;
  // Matches YYYY-MM-DDTHH:mm:ss(+|-|Z)
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:[+-]\d{2}:\d{2}|Z)$/.test(isoString);
}
