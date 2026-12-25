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
const ROW_CATEGORY_MAP = new Map(AIRCRAFT_SEAT_CONFIG.rows.map((r) => [r.row, r.category]));

export const FLIGHT_MEAL_PRICES = {
  NONE: 0,
  VEG_SANDWICH: 180,
  VEG_BIRYANI: 280,
  VEG_MEAL: 320,
  CHICKEN_MEAL: 420,
  NON_VEG_SANDWICH: 260,
  JAIN_MEAL: 320,
  GLUTEN_FREE: 350,
  WATER: 40,
  TEA_COFFEE: 90,
};

export const EXTRA_BAGGAGE_PRICES = {
  0: 0,
  5: 600,
  10: 1000,
  15: 1400,
};

export const FLEX_COMPLIMENTARY_MEALS = new Set(['WATER', 'TEA_COFFEE', 'VEG_SANDWICH', 'NON_VEG_SANDWICH']);

export const isFlexFare = (fareId) => String(fareId || '').trim().toLowerCase() === 'flex';

export function getDemoSeatPrice(seatCode, fareId = 'saver') {
  const rowNum = parseInt(String(seatCode || ''), 10);
  const base = ROW_PRICE_MAP.get(rowNum) ?? 350;
  const cat = ROW_CATEGORY_MAP.get(rowNum) || 'standard';
  if (isFlexFare(fareId) && (cat === 'standard' || cat === 'aft')) {
    return 0;
  }
  return base;
}

export function getEffectiveMealUnitPrice(mealKey, fareId = 'saver') {
  const key = String(mealKey || 'NONE').trim().toUpperCase();
  const base = FLIGHT_MEAL_PRICES[key] ?? 0;
  if (isFlexFare(fareId) && FLEX_COMPLIMENTARY_MEALS.has(key)) {
    return 0;
  }
  return base;
}

/**
 * Parses and validates single or comma-separated seat codes against passenger count
 * and returns the normalized seat string + server-authoritative total seat cost.
 */
export function resolveFlightSeatsSelection(rawSeatInput, passengerCount = 1, fareId = 'saver') {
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

  const seatPrice = tokens.reduce((sum, code) => sum + getDemoSeatPrice(code, fareId), 0);
  return {
    seat: tokens.join(', '),
    seats: tokens,
    seatPrice,
  };
}

/**
 * Resolves authoritative flight add-on pricing (seats, extra baggage, meals)
 * factoring in fare-tier inclusions (e.g. Flex complimentary standard seat & snack).
 */
export function resolveFlightAddOnPricing({ fareId = 'saver', seat, extraBaggageKg = 0, meal = 'NONE', passengerCount = 1 } = {}) {
  const normalizedBaggageKg = Number(extraBaggageKg || 0);
  const normalizedMeal = String(meal || 'NONE').trim().toUpperCase();
  if (!Number.isInteger(normalizedBaggageKg) || !Object.prototype.hasOwnProperty.call(EXTRA_BAGGAGE_PRICES, normalizedBaggageKg)) {
    throw inputError('Unsupported extra baggage selection');
  }
  if (!Object.prototype.hasOwnProperty.call(FLIGHT_MEAL_PRICES, normalizedMeal)) {
    throw inputError('Unsupported meal selection');
  }

  const seatResult = resolveFlightSeatsSelection(seat, passengerCount, fareId);
  const baggagePrice = EXTRA_BAGGAGE_PRICES[normalizedBaggageKg];
  const mealPrice = getEffectiveMealUnitPrice(normalizedMeal, fareId) * passengerCount;
  const addOnsTotal = seatResult.seatPrice + baggagePrice + mealPrice;

  return {
    seat: seatResult.seat,
    seats: seatResult.seats,
    seatPrice: seatResult.seatPrice,
    extraBaggageKg: normalizedBaggageKg,
    baggagePrice,
    meal: normalizedMeal,
    mealPrice,
    addOnsTotal,
  };
}
