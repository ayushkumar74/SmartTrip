import { formatFlightIsoTimestamp } from '../../../utils/flightTimezone.js';

export const CARRIER_CATALOG = {
  '6E': { code: '6E', icao: 'IGO', name: 'IndiGo', fullService: false, country: 'India' },
  AI: { code: 'AI', icao: 'AIC', name: 'Air India', fullService: true, country: 'India' },
  IX: { code: 'IX', icao: 'AXB', name: 'Air India Express', fullService: false, country: 'India' },
  QP: { code: 'QP', icao: 'AKJ', name: 'Akasa Air', fullService: false, country: 'India' },
  SG: { code: 'SG', icao: 'SEJ', name: 'SpiceJet', fullService: false, country: 'India' },
  '9I': { code: '9I', icao: 'LLR', name: 'Alliance Air', fullService: false, country: 'India' },
};

const INDIAN_HUB_NAMES = {
  DEL: { city: 'New Delhi', name: 'Indira Gandhi International Airport' },
  BOM: { city: 'Mumbai', name: 'Chhatrapati Shivaji Maharaj International Airport' },
  BLR: { city: 'Bengaluru', name: 'Kempegowda International Airport' },
  MAA: { city: 'Chennai', name: 'Chennai International Airport' },
  HYD: { city: 'Hyderabad', name: 'Rajiv Gandhi International Airport' },
  CCU: { city: 'Kolkata', name: 'Netaji Subhas Chandra Bose International Airport' },
  PNQ: { city: 'Pune', name: 'Pune Airport' },
  COK: { city: 'Kochi', name: 'Cochin International Airport' },
  GOI: { city: 'Goa', name: 'Goa International Airport (Dabolim)' },
  GOX: { city: 'Goa (Mopa)', name: 'Manohar International Airport' },
  AMD: { city: 'Ahmedabad', name: 'Sardar Vallabhbhai Patel International Airport' },
  PAT: { city: 'Patna', name: 'Jay Prakash Narayan International Airport' },
  IXC: { city: 'Chandigarh', name: 'Shaheed Bhagat Singh International Airport' },
  JAI: { city: 'Jaipur', name: 'Jaipur International Airport' },
  LKO: { city: 'Lucknow', name: 'Chaudhary Charan Singh International Airport' },
  GAU: { city: 'Guwahati', name: 'Lokpriya Gopinath Bordoloi International Airport' },
  TRV: { city: 'Thiruvananthapuram', name: 'Thiruvananthapuram International Airport' },
  IXR: { city: 'Ranchi', name: 'Birsa Munda Airport' },
  DED: { city: 'Dehradun', name: 'Jolly Grant Airport' },
  VGA: { city: 'Vijayawada', name: 'Vijayawada International Airport' },
  SXR: { city: 'Srinagar', name: 'Sheikh ul-Alam International Airport' },
  IXL: { city: 'Leh', name: 'Kushok Bakula Rimpochee Airport' },
  BBI: { city: 'Bhubaneswar', name: 'Biju Patnaik International Airport' },
  VTZ: { city: 'Visakhapatnam', name: 'Visakhapatnam International Airport' },
  NAG: { city: 'Nagpur', name: 'Dr. Babasaheb Ambedkar International Airport' },
  IDR: { city: 'Indore', name: 'Devi Ahilya Bai Holkar Airport' },
  STV: { city: 'Surat', name: 'Surat International Airport' },
  VNS: { city: 'Varanasi', name: 'Lal Bahadur Shastri International Airport' },
  ATQ: { city: 'Amritsar', name: 'Sri Guru Ram Dass Jee International Airport' },
  IXB: { city: 'Bagdogra', name: 'Bagdogra International Airport' },
};

const INDIAN_AIRPORTS = new Set([
  'DEL', 'BOM', 'BLR', 'MAA', 'HYD', 'CCU', 'PAT', 'PNQ', 'GOI', 'GOX',
  'AMD', 'COK', 'IXC', 'JAI', 'LKO', 'GAU', 'TRV', 'IXR', 'DED', 'VGA',
  'SXR', 'IXL', 'BBI', 'VTZ', 'NAG', 'IDR', 'STV', 'VNS', 'ATQ', 'IXB',
]);

export function isIndianAirportCode(code) {
  return INDIAN_AIRPORTS.has(String(code || '').trim().toUpperCase());
}

/**
 * Legacy Vistara (UK) merged into Air India (AI 2XXX flights).
 * Normalizes any residual UK carrier references into Air India.
 */
export function normalizeLegacyCarrier(airlineCode, airlineName, flightNumber) {
  const code = String(airlineCode || '').trim().toUpperCase();
  if (code === 'UK') {
    const rawNum = String(flightNumber || '').replace(/^UK-?/i, '').replace(/\D/g, '');
    const legacyDigits = rawNum ? rawNum.padStart(3, '0').slice(-3) : '812';
    return {
      airlineCode: 'AI',
      airlineName: 'Air India',
      airlineIcaoCode: 'AIC',
      flightNumber: `AI-2${legacyDigits}`,
      airlineLogoUrl: '/images/airlines/AI.png',
    };
  }
  const catalogEntry = CARRIER_CATALOG[code];
  return {
    airlineCode: code,
    airlineName: catalogEntry?.name || airlineName || code,
    airlineIcaoCode: catalogEntry?.icao || null,
    flightNumber,
    airlineLogoUrl: null,
  };
}

/**
 * Route definitions specify one-way directional pairs cleanly, and are mirrored automatically
 * for realistic round-trip / return corridor coverage where reverse entries aren't explicitly customized.
 * Flight numbers use authentic carrier prefixes and Vistara legacy AI-2XXX numbers where applicable.
 */
const EXPLICIT_ROUTE_SCHEDULES = {
  // ── PAT <-> MAA (Patna - Chennai) ───────────────────────────────────────────
  'PAT-MAA': [
    { airlineCode: '6E', flightNumber: '6E-6128', dep: '07:25', dur: 155, stops: 0, basePrice: 6450, seats: 24 },
    { airlineCode: 'IX', flightNumber: 'IX-2814', dep: '12:50', dur: 160, stops: 0, basePrice: 5980, seats: 18 },
    { airlineCode: '6E', flightNumber: '6E-6432', dep: '19:15', dur: 155, stops: 0, basePrice: 6890, seats: 14 },
    { airlineCode: 'AI', flightNumber: 'AI-2412', dep: '09:40', dur: 295, stops: 1, basePrice: 7650, seats: 16, via: 'DEL', aircraftNote: 'Legacy Vistara cabin via Delhi' },
    { airlineCode: 'QP', flightNumber: 'QP-1542', dep: '14:20', dur: 270, stops: 1, basePrice: 6290, seats: 19, via: 'BLR' },
    { airlineCode: 'SG', flightNumber: 'SG-341', dep: '16:10', dur: 285, stops: 1, basePrice: 5790, seats: 11, via: 'HYD' },
    { airlineCode: 'AI', flightNumber: 'AI-416', dep: '18:05', dur: 315, stops: 1, basePrice: 7990, seats: 9, via: 'BOM', cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
  ],
  'MAA-PAT': [
    { airlineCode: '6E', flightNumber: '6E-6129', dep: '06:10', dur: 155, stops: 0, basePrice: 6390, seats: 22 },
    { airlineCode: 'IX', flightNumber: 'IX-2815', dep: '10:35', dur: 160, stops: 0, basePrice: 5920, seats: 20 },
    { airlineCode: '6E', flightNumber: '6E-6433', dep: '16:50', dur: 155, stops: 0, basePrice: 6780, seats: 15 },
    { airlineCode: 'AI', flightNumber: 'AI-2413', dep: '08:15', dur: 290, stops: 1, basePrice: 7580, seats: 17, via: 'DEL', aircraftNote: 'Legacy Vistara cabin via Delhi' },
    { airlineCode: 'QP', flightNumber: 'QP-1543', dep: '13:10', dur: 265, stops: 1, basePrice: 6180, seats: 14, via: 'BLR' },
    { airlineCode: 'SG', flightNumber: 'SG-342', dep: '15:25', dur: 280, stops: 1, basePrice: 5740, seats: 10, via: 'HYD' },
  ],

  // ── DEL <-> PNQ (Delhi - Pune) ──────────────────────────────────────────────
  'DEL-PNQ': [
    { airlineCode: 'QP', flightNumber: 'QP-1604', dep: '06:30', dur: 130, stops: 0, basePrice: 4850, seats: 26 },
    { airlineCode: '6E', flightNumber: '6E-2311', dep: '08:15', dur: 130, stops: 0, basePrice: 5190, seats: 31 },
    { airlineCode: 'AI', flightNumber: 'AI-2841', dep: '10:45', dur: 135, stops: 0, basePrice: 6120, seats: 20, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'], aircraftNote: 'A320neo · Legacy Vistara service' },
    { airlineCode: 'IX', flightNumber: 'IX-1124', dep: '13:20', dur: 130, stops: 0, basePrice: 4690, seats: 18 },
    { airlineCode: 'SG', flightNumber: 'SG-8932', dep: '16:05', dur: 135, stops: 0, basePrice: 4490, seats: 15 },
    { airlineCode: '6E', flightNumber: '6E-5142', dep: '18:50', dur: 130, stops: 0, basePrice: 5490, seats: 19 },
    { airlineCode: 'AI', flightNumber: 'AI-849', dep: '21:15', dur: 135, stops: 0, basePrice: 5890, seats: 14, cabins: ['ECONOMY', 'BUSINESS'] },
    { airlineCode: 'AI', flightNumber: 'AI-2920', dep: '14:40', dur: 245, stops: 1, basePrice: 6690, seats: 12, via: 'BOM' },
  ],
  'PNQ-DEL': [
    { airlineCode: '6E', flightNumber: '6E-2312', dep: '06:00', dur: 130, stops: 0, basePrice: 5150, seats: 29 },
    { airlineCode: 'IX', flightNumber: 'IX-1125', dep: '09:10', dur: 130, stops: 0, basePrice: 4650, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-2842', dep: '11:35', dur: 135, stops: 0, basePrice: 6050, seats: 18, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1605', dep: '14:55', dur: 130, stops: 0, basePrice: 4890, seats: 24 },
    { airlineCode: 'SG', flightNumber: 'SG-8933', dep: '18:20', dur: 135, stops: 0, basePrice: 4520, seats: 13 },
    { airlineCode: 'AI', flightNumber: 'AI-850', dep: '20:40', dur: 135, stops: 0, basePrice: 5950, seats: 16, cabins: ['ECONOMY', 'BUSINESS'] },
  ],

  // ── DEL <-> BOM (Delhi - Mumbai) ────────────────────────────────────────────
  'DEL-BOM': [
    { airlineCode: 'QP', flightNumber: 'QP-1120', dep: '06:45', dur: 130, stops: 0, basePrice: 4590, seats: 28 },
    { airlineCode: '6E', flightNumber: '6E-2104', dep: '08:30', dur: 130, stops: 0, basePrice: 4990, seats: 34 },
    { airlineCode: 'AI', flightNumber: 'AI-2951', dep: '11:00', dur: 135, stops: 0, basePrice: 5890, seats: 22, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'IX', flightNumber: 'IX-1248', dep: '13:45', dur: 135, stops: 0, basePrice: 4450, seats: 21 },
    { airlineCode: 'SG', flightNumber: 'SG-8169', dep: '16:20', dur: 135, stops: 0, basePrice: 4390, seats: 16 },
    { airlineCode: 'AI', flightNumber: 'AI-865', dep: '19:10', dur: 135, stops: 0, basePrice: 6150, seats: 18, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: '6E', flightNumber: '6E-6712', dep: '21:30', dur: 130, stops: 0, basePrice: 4780, seats: 25 },
  ],

  // ── DEL <-> BLR (Delhi - Bengaluru) ─────────────────────────────────────────
  'DEL-BLR': [
    { airlineCode: 'IX', flightNumber: 'IX-2710', dep: '06:15', dur: 165, stops: 0, basePrice: 5290, seats: 24 },
    { airlineCode: '6E', flightNumber: '6E-2131', dep: '08:40', dur: 160, stops: 0, basePrice: 5650, seats: 30 },
    { airlineCode: 'AI', flightNumber: 'AI-2817', dep: '11:20', dur: 165, stops: 0, basePrice: 6590, seats: 20, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1352', dep: '14:50', dur: 165, stops: 0, basePrice: 5390, seats: 22 },
    { airlineCode: 'SG', flightNumber: 'SG-518', dep: '17:30', dur: 170, stops: 0, basePrice: 5150, seats: 14 },
    { airlineCode: 'AI', flightNumber: 'AI-803', dep: '20:05', dur: 165, stops: 0, basePrice: 6420, seats: 18, cabins: ['ECONOMY', 'BUSINESS'] },
  ],

  // ── DEL <-> MAA (Delhi - Chennai) ───────────────────────────────────────────
  'DEL-MAA': [
    { airlineCode: '6E', flightNumber: '6E-2081', dep: '07:05', dur: 165, stops: 0, basePrice: 5590, seats: 27 },
    { airlineCode: 'IX', flightNumber: 'IX-1622', dep: '10:15', dur: 170, stops: 0, basePrice: 5190, seats: 19 },
    { airlineCode: 'AI', flightNumber: 'AI-2833', dep: '13:40', dur: 165, stops: 0, basePrice: 6490, seats: 22, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'SG', flightNumber: 'SG-107', dep: '17:15', dur: 170, stops: 0, basePrice: 4990, seats: 13 },
    { airlineCode: 'QP', flightNumber: 'QP-1410', dep: '19:45', dur: 255, stops: 1, basePrice: 5350, seats: 17, via: 'HYD' },
  ],

  // ── DEL <-> HYD (Delhi - Hyderabad) ─────────────────────────────────────────
  'DEL-HYD': [
    { airlineCode: 'QP', flightNumber: 'QP-1411', dep: '06:50', dur: 135, stops: 0, basePrice: 4720, seats: 25 },
    { airlineCode: '6E', flightNumber: '6E-2019', dep: '09:20', dur: 135, stops: 0, basePrice: 5050, seats: 31 },
    { airlineCode: 'IX', flightNumber: 'IX-1902', dep: '12:40', dur: 140, stops: 0, basePrice: 4590, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-2879', dep: '16:10', dur: 135, stops: 0, basePrice: 5990, seats: 19, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'SG', flightNumber: 'SG-8723', dep: '19:30', dur: 140, stops: 0, basePrice: 4480, seats: 16 },
  ],

  // ── DEL <-> CCU (Delhi - Kolkata) ───────────────────────────────────────────
  'DEL-CCU': [
    { airlineCode: '6E', flightNumber: '6E-2034', dep: '07:10', dur: 135, stops: 0, basePrice: 4950, seats: 26 },
    { airlineCode: 'IX', flightNumber: 'IX-1054', dep: '11:05', dur: 140, stops: 0, basePrice: 4650, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-2763', dep: '14:30', dur: 135, stops: 0, basePrice: 5790, seats: 24, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'SG', flightNumber: 'SG-253', dep: '18:15', dur: 140, stops: 0, basePrice: 4490, seats: 14 },
  ],

  // ── DEL <-> GOI (Delhi - Goa) ───────────────────────────────────────────────
  'DEL-GOI': [
    { airlineCode: 'QP', flightNumber: 'QP-1362', dep: '08:05', dur: 155, stops: 0, basePrice: 5250, seats: 22 },
    { airlineCode: '6E', flightNumber: '6E-2158', dep: '11:40', dur: 155, stops: 0, basePrice: 5590, seats: 28 },
    { airlineCode: 'IX', flightNumber: 'IX-2610', dep: '14:25', dur: 160, stops: 0, basePrice: 4980, seats: 20 },
    { airlineCode: 'AI', flightNumber: 'AI-2883', dep: '17:50', dur: 160, stops: 0, basePrice: 6490, seats: 18, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'SG', flightNumber: 'SG-8754', dep: '20:15', dur: 160, stops: 0, basePrice: 4890, seats: 12 },
  ],

  // ── DEL <-> PAT (Delhi - Patna) ─────────────────────────────────────────────
  'DEL-PAT': [
    { airlineCode: '6E', flightNumber: '6E-2053', dep: '06:40', dur: 105, stops: 0, basePrice: 4490, seats: 28 },
    { airlineCode: 'IX', flightNumber: 'IX-1014', dep: '09:50', dur: 105, stops: 0, basePrice: 4190, seats: 24 },
    { airlineCode: 'AI', flightNumber: 'AI-415', dep: '13:15', dur: 110, stops: 0, basePrice: 5250, seats: 20, cabins: ['ECONOMY', 'BUSINESS'] },
    { airlineCode: 'SG', flightNumber: 'SG-8481', dep: '16:45', dur: 110, stops: 0, basePrice: 4090, seats: 16 },
    { airlineCode: '6E', flightNumber: '6E-5018', dep: '19:35', dur: 105, stops: 0, basePrice: 4690, seats: 22 },
  ],

  // ── PAT <-> BOM (Patna - Mumbai) ────────────────────────────────────────────
  'PAT-BOM': [
    { airlineCode: '6E', flightNumber: '6E-5172', dep: '08:20', dur: 150, stops: 0, basePrice: 6190, seats: 25 },
    { airlineCode: 'SG', flightNumber: 'SG-923', dep: '13:10', dur: 155, stops: 0, basePrice: 5790, seats: 16 },
    { airlineCode: 'AI', flightNumber: 'AI-674', dep: '17:45', dur: 155, stops: 0, basePrice: 6950, seats: 19, cabins: ['ECONOMY', 'BUSINESS'] },
    { airlineCode: 'IX', flightNumber: 'IX-1284', dep: '11:30', dur: 265, stops: 1, basePrice: 5590, seats: 18, via: 'DEL' },
    { airlineCode: 'QP', flightNumber: 'QP-1182', dep: '15:20', dur: 280, stops: 1, basePrice: 5920, seats: 14, via: 'DEL' },
  ],

  // ── PAT <-> BLR (Patna - Bengaluru) ─────────────────────────────────────────
  'PAT-BLR': [
    { airlineCode: '6E', flightNumber: '6E-6314', dep: '07:50', dur: 160, stops: 0, basePrice: 6250, seats: 24 },
    { airlineCode: 'IX', flightNumber: 'IX-2736', dep: '12:35', dur: 165, stops: 0, basePrice: 5790, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-2618', dep: '16:40', dur: 165, stops: 0, basePrice: 7190, seats: 17, cabins: ['ECONOMY', 'PREMIUM_ECONOMY'] },
    { airlineCode: 'QP', flightNumber: 'QP-1384', dep: '19:55', dur: 165, stops: 0, basePrice: 5990, seats: 19 },
    { airlineCode: 'SG', flightNumber: 'SG-442', dep: '10:15', dur: 270, stops: 1, basePrice: 5540, seats: 13, via: 'HYD' },
  ],

  // ── PAT <-> HYD (Patna - Hyderabad) ─────────────────────────────────────────
  'PAT-HYD': [
    { airlineCode: '6E', flightNumber: '6E-618', dep: '09:10', dur: 125, stops: 0, basePrice: 5490, seats: 23 },
    { airlineCode: 'IX', flightNumber: 'IX-2860', dep: '14:55', dur: 130, stops: 0, basePrice: 5090, seats: 19 },
    { airlineCode: 'SG', flightNumber: 'SG-372', dep: '18:40', dur: 130, stops: 0, basePrice: 4890, seats: 15 },
    { airlineCode: 'AI', flightNumber: 'AI-2434', dep: '11:20', dur: 245, stops: 1, basePrice: 6290, seats: 14, via: 'DEL' },
  ],

  // ── PAT <-> CCU (Patna - Kolkata, includes Alliance Air regional) ───────────
  'PAT-CCU': [
    { airlineCode: '6E', flightNumber: '6E-6424', dep: '08:45', dur: 75, stops: 0, basePrice: 3650, seats: 26 },
    { airlineCode: '9I', flightNumber: '9I-718', dep: '12:15', dur: 85, stops: 0, basePrice: 3420, seats: 18, daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    { airlineCode: 'IX', flightNumber: 'IX-1512', dep: '16:30', dur: 75, stops: 0, basePrice: 3520, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-776', dep: '19:15', dur: 80, stops: 0, basePrice: 4190, seats: 16 },
  ],

  // ── PAT <-> IXC (Patna - Chandigarh) ────────────────────────────────────────
  'PAT-IXC': [
    { airlineCode: '6E', flightNumber: '6E-809', dep: '10:00', dur: 145, stops: 0, basePrice: 6490, seats: 20 },
    { airlineCode: 'IX', flightNumber: 'IX-1416', dep: '14:15', dur: 250, stops: 1, basePrice: 5890, seats: 16, via: 'DEL' },
    { airlineCode: 'AI', flightNumber: 'AI-2462', dep: '17:20', dur: 265, stops: 1, basePrice: 6990, seats: 14, via: 'DEL' },
  ],

  // ── BOM <-> BLR (Mumbai - Bengaluru) ────────────────────────────────────────
  'BOM-BLR': [
    { airlineCode: 'QP', flightNumber: 'QP-1312', dep: '06:30', dur: 105, stops: 0, basePrice: 4190, seats: 28 },
    { airlineCode: '6E', flightNumber: '6E-5382', dep: '09:15', dur: 100, stops: 0, basePrice: 4450, seats: 32 },
    { airlineCode: 'IX', flightNumber: 'IX-1240', dep: '12:20', dur: 105, stops: 0, basePrice: 3980, seats: 24 },
    { airlineCode: 'AI', flightNumber: 'AI-2815', dep: '15:40', dur: 105, stops: 0, basePrice: 5250, seats: 22, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'SG', flightNumber: 'SG-408', dep: '19:10', dur: 110, stops: 0, basePrice: 3890, seats: 15 },
  ],

  // ── BOM <-> MAA (Mumbai - Chennai) ──────────────────────────────────────────
  'BOM-MAA': [
    { airlineCode: '6E', flightNumber: '6E-5314', dep: '07:15', dur: 115, stops: 0, basePrice: 4390, seats: 29 },
    { airlineCode: 'IX', flightNumber: 'IX-1642', dep: '11:30', dur: 120, stops: 0, basePrice: 4050, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-2831', dep: '15:10', dur: 115, stops: 0, basePrice: 5190, seats: 19, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1396', dep: '18:45', dur: 120, stops: 0, basePrice: 4120, seats: 23 },
  ],

  // ── BOM <-> GOI (Mumbai - Goa, includes regional) ───────────────────────────
  'BOM-GOI': [
    { airlineCode: 'QP', flightNumber: 'QP-1109', dep: '07:45', dur: 75, stops: 0, basePrice: 3190, seats: 25 },
    { airlineCode: '6E', flightNumber: '6E-5304', dep: '10:30', dur: 70, stops: 0, basePrice: 3450, seats: 30 },
    { airlineCode: '9I', flightNumber: '9I-621', dep: '13:15', dur: 80, stops: 0, basePrice: 2990, seats: 16 },
    { airlineCode: 'IX', flightNumber: 'IX-2621', dep: '16:40', dur: 75, stops: 0, basePrice: 3150, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-663', dep: '19:20', dur: 75, stops: 0, basePrice: 4250, seats: 18, cabins: ['ECONOMY', 'BUSINESS'] },
  ],

  // ── BOM <-> HYD / COK / CCU / AMD ───────────────────────────────────────────
  'BOM-HYD': [
    { airlineCode: '6E', flightNumber: '6E-5218', dep: '07:50', dur: 85, stops: 0, basePrice: 3890, seats: 28 },
    { airlineCode: 'QP', flightNumber: 'QP-1420', dep: '11:15', dur: 85, stops: 0, basePrice: 3690, seats: 24 },
    { airlineCode: 'AI', flightNumber: 'AI-2851', dep: '15:05', dur: 90, stops: 0, basePrice: 4690, seats: 20, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'IX', flightNumber: 'IX-1920', dep: '18:30', dur: 90, stops: 0, basePrice: 3590, seats: 22 },
  ],
  'BOM-COK': [
    { airlineCode: '6E', flightNumber: '6E-5388', dep: '08:10', dur: 115, stops: 0, basePrice: 4490, seats: 24 },
    { airlineCode: 'IX', flightNumber: 'IX-2412', dep: '12:50', dur: 120, stops: 0, basePrice: 4120, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-2865', dep: '16:25', dur: 120, stops: 0, basePrice: 5390, seats: 19, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1340', dep: '20:00', dur: 120, stops: 0, basePrice: 4290, seats: 20 },
  ],
  'BOM-CCU': [
    { airlineCode: '6E', flightNumber: '6E-5264', dep: '06:55', dur: 155, stops: 0, basePrice: 5490, seats: 26 },
    { airlineCode: 'IX', flightNumber: 'IX-1226', dep: '11:40', dur: 160, stops: 0, basePrice: 5090, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-2753', dep: '15:30', dur: 155, stops: 0, basePrice: 6350, seats: 19, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'SG', flightNumber: 'SG-483', dep: '19:40', dur: 160, stops: 0, basePrice: 4950, seats: 15 },
  ],

  // ── BLR <-> MAA / HYD / PNQ / COK / GOI ─────────────────────────────────────
  'BLR-MAA': [
    { airlineCode: '6E', flightNumber: '6E-6319', dep: '07:20', dur: 60, stops: 0, basePrice: 2890, seats: 28 },
    { airlineCode: '9I', flightNumber: '9I-512', dep: '10:15', dur: 70, stops: 0, basePrice: 2690, seats: 18 },
    { airlineCode: 'IX', flightNumber: 'IX-1658', dep: '14:40', dur: 65, stops: 0, basePrice: 2790, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-562', dep: '18:20', dur: 65, stops: 0, basePrice: 3490, seats: 19, cabins: ['ECONOMY', 'BUSINESS'] },
  ],
  'BLR-HYD': [
    { airlineCode: 'QP', flightNumber: 'QP-1324', dep: '07:05', dur: 75, stops: 0, basePrice: 3090, seats: 25 },
    { airlineCode: '6E', flightNumber: '6E-6471', dep: '10:50', dur: 70, stops: 0, basePrice: 3290, seats: 30 },
    { airlineCode: 'IX', flightNumber: 'IX-2745', dep: '15:15', dur: 75, stops: 0, basePrice: 2990, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-2890', dep: '19:10', dur: 75, stops: 0, basePrice: 3990, seats: 18, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
  ],
  'BLR-PNQ': [
    { airlineCode: 'QP', flightNumber: 'QP-1370', dep: '07:40', dur: 95, stops: 0, basePrice: 3890, seats: 24 },
    { airlineCode: '6E', flightNumber: '6E-6192', dep: '11:25', dur: 90, stops: 0, basePrice: 4190, seats: 29 },
    { airlineCode: 'IX', flightNumber: 'IX-2718', dep: '15:50', dur: 95, stops: 0, basePrice: 3750, seats: 20 },
    { airlineCode: 'AI', flightNumber: 'AI-2860', dep: '19:40', dur: 95, stops: 0, basePrice: 4890, seats: 18, cabins: ['ECONOMY', 'PREMIUM_ECONOMY'] },
  ],
  'BLR-COK': [
    { airlineCode: '6E', flightNumber: '6E-6412', dep: '08:00', dur: 70, stops: 0, basePrice: 3150, seats: 25 },
    { airlineCode: 'IX', flightNumber: 'IX-1612', dep: '12:15', dur: 75, stops: 0, basePrice: 2950, seats: 22 },
    { airlineCode: '9I', flightNumber: '9I-531', dep: '15:45', dur: 80, stops: 0, basePrice: 2790, seats: 17 },
    { airlineCode: 'AI', flightNumber: 'AI-509', dep: '19:05', dur: 75, stops: 0, basePrice: 3890, seats: 18 },
  ],
  'BLR-GOI': [
    { airlineCode: 'QP', flightNumber: 'QP-1335', dep: '08:15', dur: 80, stops: 0, basePrice: 3390, seats: 24 },
    { airlineCode: '6E', flightNumber: '6E-6281', dep: '12:40', dur: 80, stops: 0, basePrice: 3590, seats: 26 },
    { airlineCode: 'IX', flightNumber: 'IX-2780', dep: '16:55', dur: 85, stops: 0, basePrice: 3250, seats: 20 },
    { airlineCode: 'AI', flightNumber: 'AI-2845', dep: '20:10', dur: 85, stops: 0, basePrice: 4390, seats: 15 },
  ],

  // ── HYD <-> MAA / PNQ / CCU ─────────────────────────────────────────────────
  'HYD-MAA': [
    { airlineCode: '6E', flightNumber: '6E-6198', dep: '07:30', dur: 75, stops: 0, basePrice: 3290, seats: 27 },
    { airlineCode: '9I', flightNumber: '9I-882', dep: '11:45', dur: 85, stops: 0, basePrice: 3050, seats: 16 },
    { airlineCode: 'IX', flightNumber: 'IX-2840', dep: '15:30', dur: 80, stops: 0, basePrice: 3150, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-546', dep: '19:00', dur: 80, stops: 0, basePrice: 4090, seats: 18 },
  ],
  'HYD-PNQ': [
    { airlineCode: '6E', flightNumber: '6E-642', dep: '08:10', dur: 80, stops: 0, basePrice: 3690, seats: 24 },
    { airlineCode: 'IX', flightNumber: 'IX-1952', dep: '13:25', dur: 85, stops: 0, basePrice: 3490, seats: 20 },
    { airlineCode: 'AI', flightNumber: 'AI-2810', dep: '18:15', dur: 85, stops: 0, basePrice: 4490, seats: 17 },
  ],
  'CCU-MAA': [
    { airlineCode: '6E', flightNumber: '6E-6254', dep: '07:10', dur: 145, stops: 0, basePrice: 5190, seats: 25 },
    { airlineCode: 'IX', flightNumber: 'IX-1564', dep: '11:55', dur: 150, stops: 0, basePrice: 4850, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-2745', dep: '16:15', dur: 145, stops: 0, basePrice: 5990, seats: 18, cabins: ['ECONOMY', 'PREMIUM_ECONOMY'] },
    { airlineCode: 'SG', flightNumber: 'SG-412', dep: '19:45', dur: 150, stops: 0, basePrice: 4690, seats: 15 },
  ],
  'DEL-AMD': [
    { airlineCode: 'QP', flightNumber: 'QP-1512', dep: '07:20', dur: 95, stops: 0, basePrice: 3890, seats: 26 },
    { airlineCode: '6E', flightNumber: '6E-2092', dep: '10:40', dur: 95, stops: 0, basePrice: 4190, seats: 30 },
    { airlineCode: 'IX', flightNumber: 'IX-1164', dep: '14:15', dur: 100, stops: 0, basePrice: 3750, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-2819', dep: '17:50', dur: 100, stops: 0, basePrice: 4890, seats: 19, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'SG', flightNumber: 'SG-8193', dep: '20:30', dur: 100, stops: 0, basePrice: 3690, seats: 14 },
  ],
  'DEL-COK': [
    { airlineCode: '6E', flightNumber: '6E-2124', dep: '06:50', dur: 190, stops: 0, basePrice: 6490, seats: 26 },
    { airlineCode: 'IX', flightNumber: 'IX-1064', dep: '11:30', dur: 195, stops: 0, basePrice: 5990, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-2839', dep: '15:45', dur: 190, stops: 0, basePrice: 7490, seats: 19, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1368', dep: '09:15', dur: 295, stops: 1, basePrice: 6150, seats: 16, via: 'BOM' },
  ],
  'DEL-IXC': [
    { airlineCode: '6E', flightNumber: '6E-2194', dep: '07:45', dur: 60, stops: 0, basePrice: 3190, seats: 24 },
    { airlineCode: '9I', flightNumber: '9I-831', dep: '11:20', dur: 70, stops: 0, basePrice: 2890, seats: 16 },
    { airlineCode: 'AI', flightNumber: 'AI-461', dep: '16:50', dur: 60, stops: 0, basePrice: 3690, seats: 18, cabins: ['ECONOMY', 'BUSINESS'] },
    { airlineCode: 'IX', flightNumber: 'IX-1324', dep: '19:40', dur: 65, stops: 0, basePrice: 2990, seats: 21 },
  ],

  // ── MAA <-> IXC (Chennai - Chandigarh) ──────────────────────────────────────
  'MAA-IXC': [
    { airlineCode: '6E', flightNumber: '6E-6824', dep: '06:20', dur: 195, stops: 0, basePrice: 6790, seats: 24 },
    { airlineCode: 'IX', flightNumber: 'IX-1684', dep: '11:10', dur: 200, stops: 0, basePrice: 6250, seats: 20 },
    { airlineCode: 'AI', flightNumber: 'AI-2894', dep: '08:40', dur: 310, stops: 1, basePrice: 7490, seats: 18, via: 'DEL', cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1462', dep: '14:25', dur: 295, stops: 1, basePrice: 6420, seats: 19, via: 'BOM' },
    { airlineCode: 'SG', flightNumber: 'SG-478', dep: '17:50', dur: 320, stops: 1, basePrice: 5980, seats: 14, via: 'DEL' },
  ],

  // ── PAT <-> PNQ (Patna - Pune) ──────────────────────────────────────────────
  'PAT-PNQ': [
    { airlineCode: '6E', flightNumber: '6E-6742', dep: '07:15', dur: 155, stops: 0, basePrice: 6190, seats: 23 },
    { airlineCode: 'IX', flightNumber: 'IX-1594', dep: '13:35', dur: 160, stops: 0, basePrice: 5790, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-2486', dep: '09:30', dur: 275, stops: 1, basePrice: 7150, seats: 17, via: 'DEL', cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1592', dep: '15:10', dur: 265, stops: 1, basePrice: 6050, seats: 18, via: 'BLR' },
    { airlineCode: 'SG', flightNumber: 'SG-8412', dep: '18:20', dur: 285, stops: 1, basePrice: 5640, seats: 13, via: 'HYD' },
  ],

  // ── Additional Indian Trunk & Tier-2 Corridors ──────────────────────────────
  'BOM-IXC': [
    { airlineCode: '6E', flightNumber: '6E-5321', dep: '06:50', dur: 145, stops: 0, basePrice: 5490, seats: 26 },
    { airlineCode: 'IX', flightNumber: 'IX-1262', dep: '10:35', dur: 150, stops: 0, basePrice: 4990, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-2942', dep: '14:55', dur: 150, stops: 0, basePrice: 6390, seats: 19, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1318', dep: '18:30', dur: 145, stops: 0, basePrice: 5150, seats: 24 },
  ],
  'BOM-PNQ': [
    { airlineCode: '9I', flightNumber: '9I-608', dep: '07:30', dur: 55, stops: 0, basePrice: 2490, seats: 19 },
    { airlineCode: '6E', flightNumber: '6E-5190', dep: '13:15', dur: 50, stops: 0, basePrice: 2790, seats: 26 },
    { airlineCode: 'AI', flightNumber: 'AI-659', dep: '18:45', dur: 55, stops: 0, basePrice: 3290, seats: 18, cabins: ['ECONOMY', 'BUSINESS'] },
  ],
  'BOM-AMD': [
    { airlineCode: 'QP', flightNumber: 'QP-1154', dep: '07:05', dur: 75, stops: 0, basePrice: 2890, seats: 28 },
    { airlineCode: '6E', flightNumber: '6E-5241', dep: '11:20', dur: 70, stops: 0, basePrice: 3150, seats: 31 },
    { airlineCode: 'IX', flightNumber: 'IX-1214', dep: '15:40', dur: 75, stops: 0, basePrice: 2790, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-2915', dep: '19:15', dur: 75, stops: 0, basePrice: 3890, seats: 20, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
  ],
  'BLR-IXC': [
    { airlineCode: '6E', flightNumber: '6E-6114', dep: '06:40', dur: 185, stops: 0, basePrice: 6390, seats: 25 },
    { airlineCode: 'IX', flightNumber: 'IX-2748', dep: '12:05', dur: 190, stops: 0, basePrice: 5950, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-2874', dep: '16:30', dur: 190, stops: 0, basePrice: 7290, seats: 17, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1394', dep: '19:40', dur: 285, stops: 1, basePrice: 6090, seats: 16, via: 'BOM' },
  ],
  'BLR-CCU': [
    { airlineCode: '6E', flightNumber: '6E-6381', dep: '07:10', dur: 155, stops: 0, basePrice: 5390, seats: 28 },
    { airlineCode: 'IX', flightNumber: 'IX-2790', dep: '11:50', dur: 160, stops: 0, basePrice: 4980, seats: 23 },
    { airlineCode: 'AI', flightNumber: 'AI-2757', dep: '16:05', dur: 160, stops: 0, basePrice: 6250, seats: 19, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
    { airlineCode: 'QP', flightNumber: 'QP-1366', dep: '19:25', dur: 160, stops: 0, basePrice: 5190, seats: 22 },
  ],
  'BLR-AMD': [
    { airlineCode: 'QP', flightNumber: 'QP-1548', dep: '07:55', dur: 130, stops: 0, basePrice: 4590, seats: 24 },
    { airlineCode: '6E', flightNumber: '6E-6249', dep: '13:10', dur: 130, stops: 0, basePrice: 4890, seats: 27 },
    { airlineCode: 'IX', flightNumber: 'IX-2728', dep: '17:45', dur: 135, stops: 0, basePrice: 4390, seats: 20 },
    { airlineCode: 'AI', flightNumber: 'AI-2868', dep: '20:30', dur: 135, stops: 0, basePrice: 5490, seats: 17, cabins: ['ECONOMY', 'BUSINESS'] },
  ],
  'MAA-GOI': [
    { airlineCode: '6E', flightNumber: '6E-6164', dep: '07:35', dur: 95, stops: 0, basePrice: 3890, seats: 24 },
    { airlineCode: 'IX', flightNumber: 'IX-2820', dep: '13:20', dur: 100, stops: 0, basePrice: 3650, seats: 20 },
    { airlineCode: 'SG', flightNumber: 'SG-451', dep: '18:05', dur: 100, stops: 0, basePrice: 3490, seats: 15 },
    { airlineCode: 'AI', flightNumber: 'AI-591', dep: '11:00', dur: 195, stops: 1, basePrice: 4590, seats: 16, via: 'BLR' },
  ],
  'MAA-COK': [
    { airlineCode: '6E', flightNumber: '6E-6139', dep: '07:00', dur: 75, stops: 0, basePrice: 3090, seats: 27 },
    { airlineCode: 'IX', flightNumber: 'IX-1632', dep: '12:40', dur: 80, stops: 0, basePrice: 2890, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-539', dep: '17:55', dur: 75, stops: 0, basePrice: 3690, seats: 18 },
    { airlineCode: '9I', flightNumber: '9I-543', dep: '15:10', dur: 85, stops: 0, basePrice: 2750, seats: 16 },
  ],
  'MAA-AMD': [
    { airlineCode: '6E', flightNumber: '6E-6294', dep: '07:15', dur: 150, stops: 0, basePrice: 4890, seats: 25 },
    { airlineCode: 'IX', flightNumber: 'IX-1672', dep: '13:45', dur: 155, stops: 0, basePrice: 4490, seats: 20 },
    { airlineCode: 'AI', flightNumber: 'AI-2837', dep: '18:30', dur: 155, stops: 0, basePrice: 5690, seats: 18, cabins: ['ECONOMY', 'PREMIUM_ECONOMY'] },
  ],
  'HYD-GOI': [
    { airlineCode: 'QP', flightNumber: 'QP-1438', dep: '08:20', dur: 80, stops: 0, basePrice: 3390, seats: 24 },
    { airlineCode: '6E', flightNumber: '6E-6482', dep: '13:15', dur: 80, stops: 0, basePrice: 3590, seats: 28 },
    { airlineCode: 'IX', flightNumber: 'IX-1934', dep: '17:40', dur: 85, stops: 0, basePrice: 3190, seats: 21 },
  ],
  'HYD-IXC': [
    { airlineCode: '6E', flightNumber: '6E-6310', dep: '08:05', dur: 160, stops: 0, basePrice: 5890, seats: 22 },
    { airlineCode: 'IX', flightNumber: 'IX-1972', dep: '14:10', dur: 165, stops: 0, basePrice: 5490, seats: 19 },
    { airlineCode: 'AI', flightNumber: 'AI-2849', dep: '11:25', dur: 275, stops: 1, basePrice: 6790, seats: 16, via: 'DEL' },
  ],
  'PNQ-CCU': [
    { airlineCode: '6E', flightNumber: '6E-6542', dep: '06:55', dur: 160, stops: 0, basePrice: 5790, seats: 24 },
    { airlineCode: 'IX', flightNumber: 'IX-1538', dep: '13:20', dur: 165, stops: 0, basePrice: 5390, seats: 20 },
    { airlineCode: 'AI', flightNumber: 'AI-2791', dep: '18:00', dur: 165, stops: 0, basePrice: 6590, seats: 17, cabins: ['ECONOMY', 'BUSINESS'] },
  ],
  'PNQ-GOI': [
    { airlineCode: '6E', flightNumber: '6E-6122', dep: '08:30', dur: 70, stops: 0, basePrice: 2990, seats: 25 },
    { airlineCode: 'IX', flightNumber: 'IX-2642', dep: '14:45', dur: 75, stops: 0, basePrice: 2790, seats: 21 },
    { airlineCode: 'SG', flightNumber: 'SG-1071', dep: '19:15', dur: 75, stops: 0, basePrice: 2690, seats: 15 },
  ],
  'PNQ-IXC': [
    { airlineCode: '6E', flightNumber: '6E-6210', dep: '07:20', dur: 145, stops: 0, basePrice: 5690, seats: 22 },
    { airlineCode: 'IX', flightNumber: 'IX-1192', dep: '12:40', dur: 150, stops: 0, basePrice: 5290, seats: 19 },
    { airlineCode: 'AI', flightNumber: 'AI-2828', dep: '16:55', dur: 255, stops: 1, basePrice: 6490, seats: 15, via: 'DEL' },
  ],
  'DEL-JAI': [
    { airlineCode: '6E', flightNumber: '6E-2109', dep: '07:30', dur: 60, stops: 0, basePrice: 2890, seats: 26 },
    { airlineCode: '9I', flightNumber: '9I-643', dep: '11:45', dur: 70, stops: 0, basePrice: 2650, seats: 18 },
    { airlineCode: 'AI', flightNumber: 'AI-491', dep: '17:20', dur: 60, stops: 0, basePrice: 3490, seats: 19, cabins: ['ECONOMY', 'BUSINESS'] },
  ],
  'DEL-SXR': [
    { airlineCode: 'QP', flightNumber: 'QP-1305', dep: '07:10', dur: 90, stops: 0, basePrice: 4190, seats: 24 },
    { airlineCode: '6E', flightNumber: '6E-2142', dep: '10:25', dur: 90, stops: 0, basePrice: 4490, seats: 28 },
    { airlineCode: 'IX', flightNumber: 'IX-1182', dep: '13:50', dur: 95, stops: 0, basePrice: 3990, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-2811', dep: '16:40', dur: 95, stops: 0, basePrice: 5290, seats: 18, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
  ],
  'DEL-DED': [
    { airlineCode: '6E', flightNumber: '6E-2135', dep: '08:00', dur: 55, stops: 0, basePrice: 2990, seats: 24 },
    { airlineCode: '9I', flightNumber: '9I-821', dep: '12:30', dur: 65, stops: 0, basePrice: 2790, seats: 18 },
    { airlineCode: 'AI', flightNumber: 'AI-489', dep: '16:45', dur: 60, stops: 0, basePrice: 3590, seats: 17 },
  ],
  'DEL-GAU': [
    { airlineCode: 'QP', flightNumber: 'QP-1531', dep: '06:55', dur: 155, stops: 0, basePrice: 5290, seats: 25 },
    { airlineCode: '6E', flightNumber: '6E-2046', dep: '11:15', dur: 150, stops: 0, basePrice: 5590, seats: 29 },
    { airlineCode: 'IX', flightNumber: 'IX-1196', dep: '15:30', dur: 155, stops: 0, basePrice: 5050, seats: 21 },
    { airlineCode: 'AI', flightNumber: 'AI-2885', dep: '18:50', dur: 155, stops: 0, basePrice: 6390, seats: 18, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
  ],
  'DEL-LKO': [
    { airlineCode: '6E', flightNumber: '6E-2097', dep: '07:15', dur: 70, stops: 0, basePrice: 3290, seats: 26 },
    { airlineCode: 'IX', flightNumber: 'IX-1042', dep: '12:50', dur: 75, stops: 0, basePrice: 2990, seats: 22 },
    { airlineCode: 'AI', flightNumber: 'AI-411', dep: '18:10', dur: 75, stops: 0, basePrice: 3890, seats: 20, cabins: ['ECONOMY', 'BUSINESS'] },
  ],
  'BOM-JAI': [
    { airlineCode: 'QP', flightNumber: 'QP-1138', dep: '07:45', dur: 110, stops: 0, basePrice: 4290, seats: 24 },
    { airlineCode: '6E', flightNumber: '6E-5312', dep: '12:30', dur: 110, stops: 0, basePrice: 4590, seats: 28 },
    { airlineCode: 'IX', flightNumber: 'IX-1274', dep: '16:50', dur: 115, stops: 0, basePrice: 4120, seats: 20 },
    { airlineCode: 'AI', flightNumber: 'AI-611', dep: '20:10', dur: 115, stops: 0, basePrice: 5290, seats: 18, cabins: ['ECONOMY', 'BUSINESS'] },
  ],
};

// Intentionally unserviced pairs kept empty so empty-state & unsupported-route QA stays honest
const EXPLICIT_UNSERVICED_PAIRS = new Set(['PAT-JAI', 'JAI-PAT']);

function buildTemplatesForRoute(from, to) {
  const forwardKey = `${from}-${to}`;
  if (EXPLICIT_UNSERVICED_PAIRS.has(forwardKey)) {
    return [];
  }
  if (EXPLICIT_ROUTE_SCHEDULES[forwardKey]) {
    return EXPLICIT_ROUTE_SCHEDULES[forwardKey];
  }
  // Automatically mirror curated reverse route with realistic shifted flight number & staggered timing
  const reverseKey = `${to}-${from}`;
  const reverseTemplates = EXPLICIT_ROUTE_SCHEDULES[reverseKey];
  if (reverseTemplates) {
    return reverseTemplates.map((tpl, idx) => {
      const [hh, mm] = tpl.dep.split(':').map(Number);
      const shiftedTotalMin = (hh * 60 + mm + 150 + idx * 15) % (24 * 60);
      const newH = String(Math.floor(shiftedTotalMin / 60)).padStart(2, '0');
      const newM = String(shiftedTotalMin % 60).padStart(2, '0');
      const match = tpl.flightNumber.match(/^([A-Z0-9]+-)(\d+)$/);
      const returnNum = match ? `${match[1]}${Number(match[2]) + 1}` : `${tpl.flightNumber}R`;
      return {
        ...tpl,
        dep: `${newH}:${newM}`,
        flightNumber: returnNum,
      };
    });
  }

  // Deterministic 1-stop connecting hub-and-spoke fallback across curated Indian airports
  if (INDIAN_AIRPORTS.has(from) && INDIAN_AIRPORTS.has(to)) {
    const candidateHubs = ['DEL', 'BOM', 'BLR', 'HYD'].filter((hub) => hub !== from && hub !== to);
    const seed = deterministicHash(forwardKey);
    const primaryHub = candidateHubs[seed % candidateHubs.length] || 'DEL';
    const secondaryHub = candidateHubs[(seed + 1) % candidateHubs.length] || 'BOM';
    const baseSeedPrice = 5400 + (seed % 14) * 150;
    return [
      { airlineCode: '6E', flightNumber: `6E-${4100 + (seed % 800)}`, dep: '07:35', dur: 255, stops: 1, basePrice: baseSeedPrice, seats: 22, via: primaryHub },
      { airlineCode: 'IX', flightNumber: `IX-${1700 + (seed % 700)}`, dep: '12:15', dur: 270, stops: 1, basePrice: baseSeedPrice - 320, seats: 18, via: primaryHub },
      { airlineCode: 'AI', flightNumber: `AI-${2600 + (seed % 350)}`, dep: '16:40', dur: 280, stops: 1, basePrice: baseSeedPrice + 890, seats: 16, via: secondaryHub, cabins: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] },
      { airlineCode: 'QP', flightNumber: `QP-${1400 + (seed % 400)}`, dep: '19:10', dur: 265, stops: 1, basePrice: baseSeedPrice - 140, seats: 19, via: secondaryHub },
    ];
  }

  return [];
}

function deterministicHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

function getDatePricingMultiplier(dateStr, flightSeed) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysAhead = Math.round((targetUtc - todayUtc) / 86400000);
  const dow = new Date(targetUtc).getUTCDay();

  let mult = 1.0;
  if (dow === 0 || dow === 5) mult += 0.14; // Fri/Sun peak demand
  else if (dow === 2 || dow === 3) mult -= 0.06; // Tue/Wed midweek value

  if (daysAhead <= 2) mult += 0.16;
  else if (daysAhead <= 6) mult += 0.07;
  else if (daysAhead >= 15) mult -= 0.08;

  // Deterministic +/- 4% per-date variance so changing dates shifts individual airline prices realistically
  const jitter = ((deterministicHash(`${dateStr}:${flightSeed}`) % 9) - 4) * 0.01;
  return { daysAhead, dow, mult: Math.max(0.82, mult + jitter) };
}

export function isDateWithinScheduleWindow(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysAhead = Math.round((targetUtc - todayUtc) / 86400000);
  return daysAhead >= -1 && daysAhead <= 180;
}

export function generateCuratedOffers({ from, to, date, cabinClass = 'ECONOMY', passengers = 1 }, airportMap = new Map()) {
  const depIata = String(from || '').trim().toUpperCase();
  const arrIata = String(to || '').trim().toUpperCase();
  const reqCabin = String(cabinClass || 'ECONOMY').trim().toUpperCase().replace(/\s+/g, '_');

  if (!depIata || !arrIata || depIata === arrIata || !isDateWithinScheduleWindow(date)) {
    return [];
  }

  const templates = buildTemplatesForRoute(depIata, arrIata);
  if (templates.length === 0) return [];

  const depAirportMeta = airportMap.get(depIata) || INDIAN_HUB_NAMES[depIata];
  const arrAirportMeta = airportMap.get(arrIata) || INDIAN_HUB_NAMES[arrIata];
  const depCountry = depAirportMeta?.countryCode || (isIndianAirportCode(depIata) ? 'IN' : undefined);
  const arrCountry = arrAirportMeta?.countryCode || (isIndianAirportCode(arrIata) ? 'IN' : undefined);

  const cabinMultiplier = reqCabin === 'BUSINESS' ? 2.65 : reqCabin === 'PREMIUM_ECONOMY' ? 1.48 : 1.0;

  const offers = [];
  for (const tpl of templates) {
    const carrier = CARRIER_CATALOG[tpl.airlineCode];
    if (!carrier) continue;

    const supportedCabins = tpl.cabins || ['ECONOMY'];
    if (!supportedCabins.includes(reqCabin)) continue;

    const { daysAhead, dow, mult } = getDatePricingMultiplier(date, tpl.flightNumber);
    if (Array.isArray(tpl.daysOfWeek) && !tpl.daysOfWeek.includes(dow)) continue;

    // Slight seat variance by date
    const seatOffset = deterministicHash(`seats:${date}:${tpl.flightNumber}`) % 5;
    const availableSeats = Math.max(4, tpl.seats - seatOffset + (daysAhead > 10 ? 4 : 0));
    if (availableSeats < passengers) continue;

    const [hh, mm] = tpl.dep.split(':').map(Number);
    const [y, m, d] = date.split('-').map(Number);
    const depLocalDate = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
    const arrLocalDate = new Date(depLocalDate.getTime() + tpl.dur * 60000);

    const depIso = formatFlightIsoTimestamp(
      `${date}T${tpl.dep}:00`,
      undefined,
      depIata,
      depCountry
    );
    const arrIsoDate = arrLocalDate.toISOString().slice(0, 10);
    const arrHH = String(arrLocalDate.getUTCHours()).padStart(2, '0');
    const arrMM = String(arrLocalDate.getUTCMinutes()).padStart(2, '0');
    const arrIso = formatFlightIsoTimestamp(
      `${arrIsoDate}T${arrHH}:${arrMM}:00`,
      undefined,
      arrIata,
      arrCountry
    );

    const rawPrice = Math.round((tpl.basePrice * mult * cabinMultiplier) / 10) * 10;
    const baseFare = Math.max(1200, rawPrice);
    const taxes = 45;
    const totalPrice = parseFloat((baseFare + taxes).toFixed(2));
    const isFullService = carrier.fullService || reqCabin !== 'ECONOMY';
    const checkInKg = reqCabin === 'BUSINESS' ? 30 : reqCabin === 'PREMIUM_ECONOMY' ? 20 : isFullService ? 15 : 15;
    const baggageSummary = `7kg Cabin, ${checkInKg}kg Check-in`;
    const carrierLogo = carrier.code === 'IX'
      ? '/images/airlines/IX.svg'
      : ['6E', 'AI', 'QP', 'SG'].includes(carrier.code)
        ? `/images/airlines/${carrier.code}.png`
        : null;

    const viaIata = tpl.via || null;
    const viaMeta = viaIata ? (airportMap.get(viaIata) || INDIAN_HUB_NAMES[viaIata] || null) : null;
    const viaCity = viaMeta?.city || viaIata;
    const viaName = viaMeta?.name || null;

    let segments = [];
    let layoverDuration = null;
    let layoverNote = 'Non-stop';

    if (tpl.stops > 0 && viaIata) {
      const layoverMins = 60;
      const flyingMins = Math.max(80, tpl.dur - layoverMins);
      const leg1Mins = Math.round(flyingMins * 0.48);
      const leg2Mins = Math.max(40, flyingMins - leg1Mins);

      const leg1ArrDate = new Date(depLocalDate.getTime() + leg1Mins * 60000);
      const leg2DepDate = new Date(leg1ArrDate.getTime() + layoverMins * 60000);
      const toIsoLocal = (dt, iata, country) => {
        const dStr = dt.toISOString().slice(0, 10);
        const hStr = String(dt.getUTCHours()).padStart(2, '0');
        const mStr = String(dt.getUTCMinutes()).padStart(2, '0');
        return formatFlightIsoTimestamp(`${dStr}T${hStr}:${mStr}:00`, undefined, iata, country);
      };

      const viaCountry = viaMeta?.countryCode || (isIndianAirportCode(viaIata) ? 'IN' : undefined);
      const leg1ArrIso = toIsoLocal(leg1ArrDate, viaIata, viaCountry);
      const leg2DepIso = toIsoLocal(leg2DepDate, viaIata, viaCountry);
      const numMatch = tpl.flightNumber.match(/^([A-Z0-9]+-)(\d+)$/);
      const leg2FlightNum = numMatch ? `${numMatch[1]}${Number(numMatch[2]) + 10}` : `${tpl.flightNumber}B`;

      layoverDuration = `${Math.floor(layoverMins / 60)}h ${layoverMins % 60}m`;
      layoverNote = `1 stop via ${viaCity} (${viaIata}) · ${layoverDuration} layover`;

      segments = [
        {
          index: 1,
          airline: carrier.name,
          airlineCode: carrier.code,
          flightNumber: tpl.flightNumber,
          departureAirport: depIata,
          departureAirportName: depAirportMeta?.name || null,
          departureCity: depAirportMeta?.city || depIata,
          departureTime: depIso,
          arrivalAirport: viaIata,
          arrivalAirportName: viaName,
          arrivalCity: viaCity,
          arrivalTime: leg1ArrIso,
          duration: `${Math.floor(leg1Mins / 60)}h ${leg1Mins % 60}m`,
          layoverDuration,
          layoverNote: `${layoverDuration} layover in ${viaCity} (${viaIata})`,
        },
        {
          index: 2,
          airline: carrier.name,
          airlineCode: carrier.code,
          flightNumber: leg2FlightNum,
          departureAirport: viaIata,
          departureAirportName: viaName,
          departureCity: viaCity,
          departureTime: leg2DepIso,
          arrivalAirport: arrIata,
          arrivalAirportName: arrAirportMeta?.name || null,
          arrivalCity: arrAirportMeta?.city || arrIata,
          arrivalTime: arrIso,
          duration: `${Math.floor(leg2Mins / 60)}h ${leg2Mins % 60}m`,
          layoverNote: 'Final leg',
        },
      ];
    } else {
      segments = [
        {
          index: 1,
          airline: carrier.name,
          airlineCode: carrier.code,
          flightNumber: tpl.flightNumber,
          departureAirport: depIata,
          departureAirportName: depAirportMeta?.name || null,
          departureCity: depAirportMeta?.city || depIata,
          departureTime: depIso,
          arrivalAirport: arrIata,
          arrivalAirportName: arrAirportMeta?.name || null,
          arrivalCity: arrAirportMeta?.city || arrIata,
          arrivalTime: arrIso,
          duration: `${Math.floor(tpl.dur / 60)}h ${tpl.dur % 60}m`,
          layoverNote: 'Non-stop',
        },
      ];
    }

    offers.push({
      id: `db_sched_${depIata}_${arrIata}_${date}_${tpl.flightNumber}_${reqCabin}`,
      source: 'Demo',
      providerSource: 'database',
      inventoryType: 'SAMPLE_SCHEDULE',
      isLive: false,
      airline: carrier.name,
      flightNumber: tpl.flightNumber,
      departureAirport: depIata,
      departureAirportName: depAirportMeta?.name || null,
      departureCity: depAirportMeta?.city || depIata,
      departureCountryCode: depCountry,
      arrivalAirport: arrIata,
      arrivalAirportName: arrAirportMeta?.name || null,
      arrivalCity: arrAirportMeta?.city || arrIata,
      arrivalCountryCode: arrCountry,
      departureTime: depIso,
      arrivalTime: arrIso,
      departureDate: depIso.slice(0, 10),
      arrivalDate: arrIso.slice(0, 10),
      duration: `${Math.floor(tpl.dur / 60)}h ${tpl.dur % 60}m`,
      stops: tpl.stops,
      stopoverAirport: viaIata,
      stopoverAirportName: viaName,
      stopoverCity: viaCity,
      layoverDuration,
      layoverNote,
      segments,
      cabinClass: reqCabin,
      availableSeats,
      price: baseFare,
      baseFare,
      taxes,
      totalPrice,
      currency: 'INR',
      fareBreakdown: { baseFare, taxes, total: totalPrice, currency: 'INR' },
      isRefundable: isFullService,
      refundability: isFullService ? 'Partially Refundable (Free on Flex)' : 'Non-refundable on Saver (Free on Flex)',
      fareConditions: {
        refundable: isFullService,
        cancellationFee: isFullService ? '₹2,500' : 'Non-refundable (Saver)',
        dateChangeFee: isFullService ? '₹1,500' : '₹3,000',
        baggageIncluded: baggageSummary,
      },
      baggage: baggageSummary,
      cabinBaggageKg: 7,
      cabinBaggagePieces: 1,
      checkInBaggageKg: checkInKg,
      checkInBaggagePieces: 1,
      airlineCode: carrier.code,
      airlineIcaoCode: carrier.icao,
      airlineLogoUrl: carrierLogo,
      fareOptions: [
        {
          id: 'saver',
          name: 'Saver',
          price: baseFare,
          currency: 'INR',
          cabinBaggage: '7kg',
          checkInBaggage: `${checkInKg}kg`,
          cancellationFee: isFullService ? '₹2,500' : 'Non-refundable',
          dateChangeFee: '₹3,000',
          seatSelection: 'Optional paid add-on',
          meal: 'Optional paid add-on',
          source: 'Demo',
          isLive: false,
        },
        {
          id: 'standard',
          name: 'Standard',
          price: baseFare + 1200,
          currency: 'INR',
          cabinBaggage: '7kg',
          checkInBaggage: `${checkInKg}kg`,
          cancellationFee: '₹2,500',
          dateChangeFee: '₹1,500',
          seatSelection: 'Optional paid add-on',
          meal: 'Optional paid add-on',
          source: 'Demo',
          isLive: false,
        },
        {
          id: 'flex',
          name: 'Flex',
          price: baseFare + 3500,
          currency: 'INR',
          cabinBaggage: '7kg',
          checkInBaggage: `${Math.max(25, checkInKg)}kg`,
          cancellationFee: 'Free',
          dateChangeFee: 'Free',
          seatSelection: 'Free standard seat option',
          meal: 'Complimentary snack/meal',
          source: 'Demo',
          isLive: false,
        },
      ],
    });
  }

  return offers;
}

export function resolveCuratedOfferById(flightId, airportMap = new Map()) {
  const prefix = 'db_sched_';
  if (!flightId || !String(flightId).startsWith(prefix)) return null;
  const parts = String(flightId).slice(prefix.length).split('_');
  if (parts.length < 5) return null;
  const [from, to, date, flightNumber, ...cabinRest] = parts;
  const cabinClass = cabinRest.join('_') || 'ECONOMY';
  const offers = generateCuratedOffers({ from, to, date, cabinClass, passengers: 1 }, airportMap);
  return offers.find((o) => o.flightNumber === flightNumber) || null;
}
