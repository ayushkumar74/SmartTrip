/**
 * Builds the canonical physical flight instance + date key for seat inventory locking.
 * Works consistently across Database FlightOffer (`db_*`), Curated Schedule (`db_sched_*`),
 * and Live GDS (`tp_*` / `duffel_*`) bookings so all fare tiers (Saver/Standard/Flex)
 * share the same aircraft seat map per flight number + route + departure date.
 */
export function buildFlightSeatKey(flightLike = {}) {
  const rawFlightNumber = flightLike.flightNumber || '';
  const normFlightNumber = String(rawFlightNumber)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  const dep = String(flightLike.departureAirport || flightLike.departureLocation || '')
    .trim()
    .toUpperCase();
  const arr = String(flightLike.arrivalAirport || flightLike.arrivalLocation || '')
    .trim()
    .toUpperCase();

  let depDate = '';
  if (flightLike.departureTime) {
    const parsed = new Date(flightLike.departureTime);
    if (!Number.isNaN(parsed.getTime())) {
      depDate = parsed.toISOString().slice(0, 10);
    }
  } else if (flightLike.departureDate) {
    depDate = String(flightLike.departureDate).trim().slice(0, 10);
  }

  if (normFlightNumber && dep && arr && depDate) {
    return `${normFlightNumber}|${dep}|${arr}|${depDate}`;
  }

  const fallbackId = String(flightLike.externalBookingId || flightLike.id || '').trim();
  return fallbackId || 'UNKNOWN_FLIGHT';
}

export function parseSeatTokens(rawSeatInput) {
  if (rawSeatInput === undefined || rawSeatInput === null) return [];
  return String(rawSeatInput)
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}
