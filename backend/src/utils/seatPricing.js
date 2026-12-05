const inputError = (message) => Object.assign(new Error(message), { statusCode: 400 });

export const AIRCRAFT_SEAT_CONFIG = {
  aircraftModel: 'Airbus A320neo / Boeing 737 (Single-Aisle 3-3)',
  layout: ['A', 'B', 'C', 'AISLE', 'D', 'E', 'F'],
  rows: [
    { row: 1, exit: false, extraLegroom: true, category: 'front', price: 699 },
    { row: 2, exit: false, extraLegroom: false, category: 'preferred', price: 499 },
    { row: 3, exit: false, extraLegroom: false, category: 'preferred', price: 499 },
    { row: 4, exit: false, extraLegroom: false, category: 'preferred', price: 499 },
    { row: 5, exit: false, extraLegroom: false, category: 'standard', price: 399 },
    { row: 6, exit: false, extraLegroom: false, category: 'standard', price: 399 },
    { row: 7, exit: false, extraLegroom: false, category: 'standard', price: 399 },
    { row: 8, exit: false, extraLegroom: false, category: 'standard', price: 399 },
    { row: 9, exit: false, extraLegroom: false, category: 'standard', price: 399 },
    { row: 10, exit: false, extraLegroom: false, category: 'standard', price: 399 },
    { row: 11, exit: true, extraLegroom: true, category: 'exit', price: 799 },
    { row: 12, exit: true, extraLegroom: true, category: 'exit', price: 799 },
    { row: 13, exit: false, extraLegroom: false, category: 'standard', price: 350 },
    { row: 14, exit: false, extraLegroom: false, category: 'standard', price: 350 },
    { row: 15, exit: false, extraLegroom: false, category: 'standard', price: 350 },
    { row: 16, exit: false, extraLegroom: false, category: 'aft', price: 250 },
    { row: 17, exit: false, extraLegroom: false, category: 'aft', price: 250 },
    { row: 18, exit: false, extraLegroom: false, category: 'aft', price: 250 },
    { row: 19, exit: false, extraLegroom: false, category: 'aft', price: 250 },
    { row: 20, exit: false, extraLegroom: false, category: 'aft', price: 250 },
  ],
};

export const OCCUPIED_DEMO_SEATS = new Set([
  '1C', '2A', '2D', '3B', '4F', '5A', '7C', '8E', '10B',
  '11C', '12D', '14A', '15F', '17C', '18B', '20E',
]);

export const UNAVAILABLE_DEMO_SEATS = new Set([
  '11E', '20A', '20F',
]);

const ROW_PRICE_MAP = new Map(AIRCRAFT_SEAT_CONFIG.rows.map((r) => [r.row, r.price]));

export function getDemoSeatPrice(seatCode) {
  const rowNum = parseInt(String(seatCode || ''), 10);
  return ROW_PRICE_MAP.get(rowNum) ?? 350;
}

/**
 * Parses and validates single or comma-separated seat codes against passenger count
 * and returns the normalized seat string + server-authoritative total seat cost.
 */
export function resolveFlightSeatsSelection(rawSeatInput, passengerCount = 1) {
  if (rawSeatInput === undefined || rawSeatInput === null) {
    return { seat: null, seats: [], seatPrice: 0 };
  }

  const trimmed = String(rawSeatInput).trim();
  if (!trimmed) {
    return { seat: null, seats: [], seatPrice: 0 };
  }

  const tokens = trimmed
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  if (tokens.length === 0) {
    return { seat: null, seats: [], seatPrice: 0 };
  }

  if (tokens.length > passengerCount) {
    throw inputError(`Cannot assign more seats (${tokens.length}) than passengers (${passengerCount})`);
  }

  const seen = new Set();
  for (const code of tokens) {
    if (!/^(?:[1-9]|1[0-9]|20)[A-F]$/.test(code)) {
      throw inputError(`Invalid seat selection "${code}"`);
    }
    if (seen.has(code)) {
      throw inputError(`Seat "${code}" cannot be assigned twice`);
    }
    if (OCCUPIED_DEMO_SEATS.has(code) || UNAVAILABLE_DEMO_SEATS.has(code)) {
      throw inputError(`Seat "${code}" is unavailable`);
    }
    seen.add(code);
  }

  const seatPrice = tokens.reduce((sum, code) => sum + getDemoSeatPrice(code), 0);
  return {
    seat: tokens.join(', '),
    seats: tokens,
    seatPrice,
  };
}
