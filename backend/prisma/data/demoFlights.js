// Curated, deterministic demo flight templates covering major Indian domestic
// and international routes. Used by prisma/seed.js (and seed-demo-routes.js).
// Note: PAT -> JAI is intentionally omitted so empty-route tests remain valid.

export const DEMO_FLIGHT_TEMPLATES = [
  // ── DEL ↔ BOM (Delhi ↔ Mumbai) ────────────────────────────────────────────
  {
    airlineCode: 'AI', flightNumber: 'AI-865', departureIata: 'DEL', arrivalIata: 'BOM',
    depHour: 6, depMin: 30, durationMinutes: 135, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 42, priceINR: 5400, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-5012', departureIata: 'DEL', arrivalIata: 'BOM',
    depHour: 9, depMin: 15, durationMinutes: 130, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 4850, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'UK', flightNumber: 'UK-995', departureIata: 'DEL', arrivalIata: 'BOM',
    depHour: 13, depMin: 45, durationMinutes: 135, stops: 0, cabinClass: 'PREMIUM_ECONOMY',
    availableSeats: 24, priceINR: 8900, baggageAllowance: '1 Checked (20kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 20, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'QP', flightNumber: 'QP-1120', departureIata: 'DEL', arrivalIata: 'BOM',
    depHour: 17, depMin: 20, durationMinutes: 135, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 46, priceINR: 4450, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-887', departureIata: 'DEL', arrivalIata: 'BOM',
    depHour: 20, depMin: 15, durationMinutes: 140, stops: 0, cabinClass: 'BUSINESS',
    availableSeats: 12, priceINR: 22500, baggageAllowance: '2 Checked (35kg), 1 Cabin (10kg)',
    cabinBaggageKg: 10, cabinBaggagePieces: 1, checkInBaggageKg: 35, checkInBaggagePieces: 2,
  },
  {
    airlineCode: '6E', flightNumber: '6E-5011', departureIata: 'BOM', arrivalIata: 'DEL',
    depHour: 7, depMin: 0, durationMinutes: 135, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 4950, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-866', departureIata: 'BOM', arrivalIata: 'DEL',
    depHour: 15, depMin: 30, durationMinutes: 135, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 32, priceINR: 5650, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'UK', flightNumber: 'UK-940', departureIata: 'BOM', arrivalIata: 'DEL',
    depHour: 19, depMin: 45, durationMinutes: 140, stops: 0, cabinClass: 'BUSINESS',
    availableSeats: 10, priceINR: 23400, baggageAllowance: '2 Checked (35kg), 1 Cabin (10kg)',
    cabinBaggageKg: 10, cabinBaggagePieces: 1, checkInBaggageKg: 35, checkInBaggagePieces: 2,
  },

  // ── DEL ↔ BLR (Delhi ↔ Bengaluru) ─────────────────────────────────────────
  {
    airlineCode: '6E', flightNumber: '6E-2131', departureIata: 'DEL', arrivalIata: 'BLR',
    depHour: 6, depMin: 45, durationMinutes: 165, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 5800, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-506', departureIata: 'DEL', arrivalIata: 'BLR',
    depHour: 11, depMin: 30, durationMinutes: 170, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 6250, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'SG', flightNumber: 'SG-8715', departureIata: 'DEL', arrivalIata: 'BLR',
    depHour: 16, depMin: 15, durationMinutes: 295, stops: 1, cabinClass: 'ECONOMY',
    availableSeats: 22, priceINR: 4750, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2132', departureIata: 'BLR', arrivalIata: 'DEL',
    depHour: 8, depMin: 20, durationMinutes: 165, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 5900, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'UK', flightNumber: 'UK-816', departureIata: 'BLR', arrivalIata: 'DEL',
    depHour: 18, depMin: 10, durationMinutes: 170, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 28, priceINR: 6850, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },

  // ── DEL ↔ HYD (Delhi ↔ Hyderabad) ─────────────────────────────────────────
  {
    airlineCode: '6E', flightNumber: '6E-2041', departureIata: 'DEL', arrivalIata: 'HYD',
    depHour: 7, depMin: 15, durationMinutes: 140, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 42, priceINR: 4950, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-542', departureIata: 'DEL', arrivalIata: 'HYD',
    depHour: 14, depMin: 20, durationMinutes: 145, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 30, priceINR: 5600, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2042', departureIata: 'HYD', arrivalIata: 'DEL',
    depHour: 10, depMin: 30, durationMinutes: 140, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 5100, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },

  // ── DEL ↔ MAA (Delhi ↔ Chennai) ───────────────────────────────────────────
  {
    airlineCode: 'AI', flightNumber: 'AI-429', departureIata: 'DEL', arrivalIata: 'MAA',
    depHour: 8, depMin: 0, durationMinutes: 170, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 6100, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2412', departureIata: 'DEL', arrivalIata: 'MAA',
    depHour: 15, depMin: 50, durationMinutes: 165, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 5750, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2413', departureIata: 'MAA', arrivalIata: 'DEL',
    depHour: 11, depMin: 15, durationMinutes: 170, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 35, priceINR: 5950, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },

  // ── DEL ↔ CCU (Delhi ↔ Kolkata) ───────────────────────────────────────────
  {
    airlineCode: '6E', flightNumber: '6E-2091', departureIata: 'DEL', arrivalIata: 'CCU',
    depHour: 7, depMin: 40, durationMinutes: 135, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 44, priceINR: 4800, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-762', departureIata: 'DEL', arrivalIata: 'CCU',
    depHour: 16, depMin: 30, durationMinutes: 140, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 30, priceINR: 5450, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2092', departureIata: 'CCU', arrivalIata: 'DEL',
    depHour: 11, depMin: 0, durationMinutes: 135, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 4950, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },

  // ── DEL ↔ GOI / BOM ↔ GOI / BLR ↔ GOI (Goa routes) ─────────────────────────
  {
    airlineCode: '6E', flightNumber: '6E-2481', departureIata: 'DEL', arrivalIata: 'GOI',
    depHour: 9, depMin: 10, durationMinutes: 155, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 5300, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'QP', flightNumber: 'QP-1305', departureIata: 'DEL', arrivalIata: 'GOI',
    depHour: 14, depMin: 40, durationMinutes: 160, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 42, priceINR: 4900, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-883', departureIata: 'DEL', arrivalIata: 'GOI',
    depHour: 18, depMin: 5, durationMinutes: 275, stops: 1, cabinClass: 'ECONOMY',
    availableSeats: 24, priceINR: 4550, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2482', departureIata: 'GOI', arrivalIata: 'DEL',
    depHour: 12, depMin: 30, durationMinutes: 155, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 5400, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-5341', departureIata: 'BOM', arrivalIata: 'GOI',
    depHour: 8, depMin: 45, durationMinutes: 75, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 45, priceINR: 3400, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'QP', flightNumber: 'QP-1412', departureIata: 'BOM', arrivalIata: 'GOI',
    depHour: 17, depMin: 0, durationMinutes: 75, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 3250, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-5342', departureIata: 'GOI', arrivalIata: 'BOM',
    depHour: 10, depMin: 45, durationMinutes: 75, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 42, priceINR: 3500, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'QP', flightNumber: 'QP-1508', departureIata: 'BLR', arrivalIata: 'GOI',
    depHour: 11, depMin: 20, durationMinutes: 80, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 3650, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },

  // ── DEL ↔ JAI / AMD / LKO / SXR / COK / PNQ / GAU / PAT ────────────────────
  {
    airlineCode: '6E', flightNumber: '6E-2015', departureIata: 'DEL', arrivalIata: 'JAI',
    depHour: 7, depMin: 30, durationMinutes: 60, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 3200, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2016', departureIata: 'JAI', arrivalIata: 'DEL',
    depHour: 18, depMin: 15, durationMinutes: 60, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 3350, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2177', departureIata: 'DEL', arrivalIata: 'AMD',
    depHour: 8, depMin: 10, durationMinutes: 95, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 4100, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-469', departureIata: 'DEL', arrivalIata: 'AMD',
    depHour: 17, depMin: 40, durationMinutes: 100, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 32, priceINR: 4600, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2178', departureIata: 'AMD', arrivalIata: 'DEL',
    depHour: 10, depMin: 20, durationMinutes: 95, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 4200, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2083', departureIata: 'DEL', arrivalIata: 'LKO',
    depHour: 7, depMin: 50, durationMinutes: 70, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 44, priceINR: 3450, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2084', departureIata: 'LKO', arrivalIata: 'DEL',
    depHour: 19, depMin: 30, durationMinutes: 70, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 42, priceINR: 3550, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-467', departureIata: 'DEL', arrivalIata: 'COK',
    depHour: 6, depMin: 50, durationMinutes: 190, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 32, priceINR: 6700, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2261', departureIata: 'DEL', arrivalIata: 'COK',
    depHour: 14, depMin: 15, durationMinutes: 185, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 6250, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2262', departureIata: 'COK', arrivalIata: 'DEL',
    depHour: 18, depMin: 0, durationMinutes: 190, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 6400, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2125', departureIata: 'DEL', arrivalIata: 'SXR',
    depHour: 8, depMin: 5, durationMinutes: 85, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 4700, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'UK', flightNumber: 'UK-611', departureIata: 'DEL', arrivalIata: 'SXR',
    depHour: 12, depMin: 45, durationMinutes: 90, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 26, priceINR: 5600, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2126', departureIata: 'SXR', arrivalIata: 'DEL',
    depHour: 15, depMin: 10, durationMinutes: 85, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 35, priceINR: 4850, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2251', departureIata: 'DEL', arrivalIata: 'GAU',
    depHour: 9, depMin: 40, durationMinutes: 150, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 5500, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2252', departureIata: 'GAU', arrivalIata: 'DEL',
    depHour: 13, depMin: 0, durationMinutes: 155, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 5650, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2311', departureIata: 'DEL', arrivalIata: 'PNQ',
    depHour: 10, depMin: 15, durationMinutes: 130, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 4950, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2312', departureIata: 'PNQ', arrivalIata: 'DEL',
    depHour: 16, depMin: 45, durationMinutes: 130, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 5050, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },

  // ── PAT ↔ DEL / PAT ↔ BOM / PAT ↔ IXC ─────────────────────────────────────
  {
    airlineCode: '6E', flightNumber: '6E-2054', departureIata: 'PAT', arrivalIata: 'DEL',
    depHour: 8, depMin: 30, durationMinutes: 105, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 4950, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-2053', departureIata: 'DEL', arrivalIata: 'PAT',
    depHour: 6, depMin: 15, durationMinutes: 105, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 32, priceINR: 4850, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-808', departureIata: 'PAT', arrivalIata: 'BOM',
    depHour: 14, depMin: 0, durationMinutes: 150, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 28, priceINR: 6200, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-809', departureIata: 'PAT', arrivalIata: 'IXC',
    depHour: 10, depMin: 0, durationMinutes: 150, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 22, priceINR: 5900, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },

  // ── Regional Cross-City Trunk Routes ──────────────────────────────────────
  {
    airlineCode: '6E', flightNumber: '6E-432', departureIata: 'BOM', arrivalIata: 'BLR',
    depHour: 8, depMin: 15, durationMinutes: 100, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 4200, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-433', departureIata: 'BLR', arrivalIata: 'BOM',
    depHour: 10, depMin: 45, durationMinutes: 100, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 4300, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-6112', departureIata: 'BOM', arrivalIata: 'HYD',
    depHour: 9, depMin: 0, durationMinutes: 85, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 42, priceINR: 3800, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-652', departureIata: 'BOM', arrivalIata: 'MAA',
    depHour: 11, depMin: 30, durationMinutes: 115, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 4500, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-5218', departureIata: 'BOM', arrivalIata: 'CCU',
    depHour: 13, depMin: 15, durationMinutes: 160, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 5750, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-5104', departureIata: 'BOM', arrivalIata: 'COK',
    depHour: 15, depMin: 0, durationMinutes: 115, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 4650, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-7142', departureIata: 'BLR', arrivalIata: 'HYD',
    depHour: 7, depMin: 45, durationMinutes: 75, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 44, priceINR: 3400, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-7218', departureIata: 'BLR', arrivalIata: 'MAA',
    depHour: 12, depMin: 10, durationMinutes: 60, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 46, priceINR: 2950, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-508', departureIata: 'BLR', arrivalIata: 'COK',
    depHour: 16, depMin: 20, durationMinutes: 70, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 3600, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-6401', departureIata: 'CCU', arrivalIata: 'GAU',
    depHour: 10, depMin: 15, durationMinutes: 75, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 3500, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-6402', departureIata: 'GAU', arrivalIata: 'CCU',
    depHour: 12, depMin: 30, durationMinutes: 75, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 3550, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },

  // ── INTERNATIONAL ROUTES (Dubai, Singapore, Bangkok, London, Paris) ────────
  // Note: arrHour/arrMin/arrDayOffset represent local arrival airport clock time,
  // verified so arrival > departure in both UTC-clock and real timezone-adjusted ISO.
  {
    airlineCode: 'EK', flightNumber: 'EK-511', departureIata: 'DEL', arrivalIata: 'DXB',
    depHour: 4, depMin: 15, arrHour: 6, arrMin: 35, arrDayOffset: 0, durationMinutes: 230, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 16500, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-995', departureIata: 'DEL', arrivalIata: 'DXB',
    depHour: 20, depMin: 40, arrHour: 22, arrMin: 55, arrDayOffset: 0, durationMinutes: 225, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 32, priceINR: 14800, baggageAllowance: '1 Checked (25kg), 1 Cabin (8kg)',
    cabinBaggageKg: 8, cabinBaggagePieces: 1, checkInBaggageKg: 25, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'EK', flightNumber: 'EK-513', departureIata: 'DEL', arrivalIata: 'DXB',
    depHour: 10, depMin: 35, arrHour: 12, arrMin: 50, arrDayOffset: 0, durationMinutes: 225, stops: 0, cabinClass: 'BUSINESS',
    availableSeats: 10, priceINR: 54000, baggageAllowance: '2 Checked (40kg), 1 Cabin (10kg)',
    cabinBaggageKg: 10, cabinBaggagePieces: 1, checkInBaggageKg: 40, checkInBaggagePieces: 2,
  },
  {
    airlineCode: 'EK', flightNumber: 'EK-512', departureIata: 'DXB', arrivalIata: 'DEL',
    depHour: 9, depMin: 55, arrHour: 14, arrMin: 45, arrDayOffset: 0, durationMinutes: 200, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 16200, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'EK', flightNumber: 'EK-501', departureIata: 'BOM', arrivalIata: 'DXB',
    depHour: 4, depMin: 30, arrHour: 6, arrMin: 15, arrDayOffset: 0, durationMinutes: 195, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 14200, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-1453', departureIata: 'BOM', arrivalIata: 'DXB',
    depHour: 18, depMin: 20, arrHour: 20, arrMin: 10, arrDayOffset: 0, durationMinutes: 200, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 11900, baggageAllowance: '1 Checked (20kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 20, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'EK', flightNumber: 'EK-502', departureIata: 'DXB', arrivalIata: 'BOM',
    depHour: 13, depMin: 30, arrHour: 18, arrMin: 10, arrDayOffset: 0, durationMinutes: 190, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 14500, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'SQ', flightNumber: 'SQ-403', departureIata: 'DEL', arrivalIata: 'SIN',
    depHour: 21, depMin: 55, arrHour: 6, arrMin: 10, arrDayOffset: 1, durationMinutes: 345, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 22800, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-380', departureIata: 'DEL', arrivalIata: 'SIN',
    depHour: 23, depMin: 0, arrHour: 7, arrMin: 20, arrDayOffset: 1, durationMinutes: 350, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 30, priceINR: 19900, baggageAllowance: '1 Checked (25kg), 1 Cabin (8kg)',
    cabinBaggageKg: 8, cabinBaggagePieces: 1, checkInBaggageKg: 25, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'SQ', flightNumber: 'SQ-402', departureIata: 'SIN', arrivalIata: 'DEL',
    depHour: 2, depMin: 30, arrHour: 5, arrMin: 55, arrDayOffset: 0, durationMinutes: 355, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 32, priceINR: 22400, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'SQ', flightNumber: 'SQ-423', departureIata: 'BOM', arrivalIata: 'SIN',
    depHour: 23, depMin: 35, arrHour: 7, arrMin: 40, arrDayOffset: 1, durationMinutes: 335, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 21500, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'SQ', flightNumber: 'SQ-503', departureIata: 'BLR', arrivalIata: 'SIN',
    depHour: 23, depMin: 5, arrHour: 6, arrMin: 15, arrDayOffset: 1, durationMinutes: 280, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 18900, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'TG', flightNumber: 'TG-316', departureIata: 'DEL', arrivalIata: 'BKK',
    depHour: 23, depMin: 30, arrHour: 5, arrMin: 25, arrDayOffset: 1, durationMinutes: 265, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 16800, baggageAllowance: '1 Checked (25kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 25, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-1053', departureIata: 'DEL', arrivalIata: 'BKK',
    depHour: 7, depMin: 25, arrHour: 13, arrMin: 15, arrDayOffset: 0, durationMinutes: 260, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 13900, baggageAllowance: '1 Checked (20kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 20, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'TG', flightNumber: 'TG-315', departureIata: 'BKK', arrivalIata: 'DEL',
    depHour: 17, depMin: 55, arrHour: 20, arrMin: 55, arrDayOffset: 0, durationMinutes: 270, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 16400, baggageAllowance: '1 Checked (25kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 25, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'BA', flightNumber: 'BA-142', departureIata: 'DEL', arrivalIata: 'LHR',
    depHour: 13, depMin: 25, arrHour: 17, arrMin: 35, arrDayOffset: 0, durationMinutes: 580, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 32, priceINR: 44500, baggageAllowance: '1 Checked (23kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 23, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-161', departureIata: 'DEL', arrivalIata: 'LHR',
    depHour: 2, depMin: 45, arrHour: 7, arrMin: 5, arrDayOffset: 0, durationMinutes: 590, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 28, priceINR: 41200, baggageAllowance: '2 Checked (23kg each), 1 Cabin (8kg)',
    cabinBaggageKg: 8, cabinBaggagePieces: 1, checkInBaggageKg: 46, checkInBaggagePieces: 2,
  },
  {
    airlineCode: 'BA', flightNumber: 'BA-143', departureIata: 'LHR', arrivalIata: 'DEL',
    depHour: 11, depMin: 20, arrHour: 23, arrMin: 50, arrDayOffset: 0, durationMinutes: 520, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 30, priceINR: 43800, baggageAllowance: '1 Checked (23kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 23, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'BA', flightNumber: 'BA-138', departureIata: 'BOM', arrivalIata: 'LHR',
    depHour: 13, depMin: 10, arrHour: 17, arrMin: 45, arrDayOffset: 0, durationMinutes: 605, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 30, priceINR: 45200, baggageAllowance: '1 Checked (23kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 23, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AF', flightNumber: 'AF-225', departureIata: 'DEL', arrivalIata: 'CDG',
    depHour: 1, depMin: 15, arrHour: 6, arrMin: 5, arrDayOffset: 0, durationMinutes: 560, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 28, priceINR: 46800, baggageAllowance: '1 Checked (23kg), 1 Cabin (12kg)',
    cabinBaggageKg: 12, cabinBaggagePieces: 1, checkInBaggageKg: 23, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-143', departureIata: 'DEL', arrivalIata: 'CDG',
    depHour: 13, depMin: 15, arrHour: 18, arrMin: 25, arrDayOffset: 0, durationMinutes: 580, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 26, priceINR: 43500, baggageAllowance: '2 Checked (23kg each), 1 Cabin (8kg)',
    cabinBaggageKg: 8, cabinBaggagePieces: 1, checkInBaggageKg: 46, checkInBaggagePieces: 2,
  },
  {
    airlineCode: 'AF', flightNumber: 'AF-226', departureIata: 'CDG', arrivalIata: 'DEL',
    depHour: 10, depMin: 30, arrHour: 22, arrMin: 50, arrDayOffset: 0, durationMinutes: 510, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 28, priceINR: 45900, baggageAllowance: '1 Checked (23kg), 1 Cabin (12kg)',
    cabinBaggageKg: 12, cabinBaggagePieces: 1, checkInBaggageKg: 23, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-147', departureIata: 'BOM', arrivalIata: 'CDG',
    depHour: 9, depMin: 15, arrHour: 16, arrMin: 30, arrDayOffset: 0, durationMinutes: 705, stops: 1, cabinClass: 'ECONOMY',
    availableSeats: 24, priceINR: 39800, baggageAllowance: '2 Checked (23kg each), 1 Cabin (8kg)',
    cabinBaggageKg: 8, cabinBaggagePieces: 1, checkInBaggageKg: 46, checkInBaggagePieces: 2,
  },
  {
    airlineCode: 'EK', flightNumber: 'EK-527', departureIata: 'HYD', arrivalIata: 'DXB',
    depHour: 4, depMin: 10, arrHour: 6, arrMin: 35, arrDayOffset: 0, durationMinutes: 235, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 15400, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'EK', flightNumber: 'EK-565', departureIata: 'BLR', arrivalIata: 'DXB',
    depHour: 4, depMin: 30, arrHour: 7, arrMin: 5, arrDayOffset: 0, durationMinutes: 245, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 38, priceINR: 15800, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'EK', flightNumber: 'EK-531', departureIata: 'COK', arrivalIata: 'DXB',
    depHour: 4, depMin: 25, arrHour: 7, arrMin: 0, arrDayOffset: 0, durationMinutes: 245, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 13900, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'SQ', flightNumber: 'SQ-529', departureIata: 'MAA', arrivalIata: 'SIN',
    depHour: 23, depMin: 15, arrHour: 6, arrMin: 0, arrDayOffset: 1, durationMinutes: 255, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 34, priceINR: 17900, baggageAllowance: '1 Checked (30kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 30, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-1057', departureIata: 'BOM', arrivalIata: 'BKK',
    depHour: 1, depMin: 40, arrHour: 7, arrMin: 35, arrDayOffset: 0, durationMinutes: 265, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 13200, baggageAllowance: '1 Checked (20kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 20, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'BA', flightNumber: 'BA-144', departureIata: 'DEL', arrivalIata: 'LHR',
    depHour: 10, depMin: 5, arrHour: 14, arrMin: 25, arrDayOffset: 0, durationMinutes: 590, stops: 0, cabinClass: 'BUSINESS',
    availableSeats: 8, priceINR: 128000, baggageAllowance: '2 Checked (32kg each), 2 Cabin (14kg)',
    cabinBaggageKg: 14, cabinBaggagePieces: 2, checkInBaggageKg: 64, checkInBaggagePieces: 2,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-163', departureIata: 'BLR', arrivalIata: 'LHR',
    depHour: 14, depMin: 5, arrHour: 19, arrMin: 50, arrDayOffset: 0, durationMinutes: 675, stops: 1, cabinClass: 'ECONOMY',
    availableSeats: 26, priceINR: 43200, baggageAllowance: '2 Checked (23kg each), 1 Cabin (8kg)',
    cabinBaggageKg: 8, cabinBaggagePieces: 1, checkInBaggageKg: 46, checkInBaggagePieces: 2,
  },
  {
    airlineCode: 'UK', flightNumber: 'UK-820', departureIata: 'BLR', arrivalIata: 'BOM',
    depHour: 17, depMin: 30, durationMinutes: 105, stops: 0, cabinClass: 'PREMIUM_ECONOMY',
    availableSeats: 18, priceINR: 7400, baggageAllowance: '1 Checked (20kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 20, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'SG', flightNumber: 'SG-404', departureIata: 'PNQ', arrivalIata: 'BLR',
    depHour: 9, depMin: 5, durationMinutes: 90, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 32, priceINR: 3950, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-6315', departureIata: 'BLR', arrivalIata: 'PNQ',
    depHour: 19, depMin: 10, durationMinutes: 90, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 36, priceINR: 4050, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: 'AI', flightNumber: 'AI-674', departureIata: 'CCU', arrivalIata: 'BOM',
    depHour: 16, depMin: 10, durationMinutes: 165, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 30, priceINR: 5900, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
  {
    airlineCode: '6E', flightNumber: '6E-518', departureIata: 'HYD', arrivalIata: 'BLR',
    depHour: 18, depMin: 25, durationMinutes: 75, stops: 0, cabinClass: 'ECONOMY',
    availableSeats: 40, priceINR: 3450, baggageAllowance: '1 Checked (15kg), 1 Cabin (7kg)',
    cabinBaggageKg: 7, cabinBaggagePieces: 1, checkInBaggageKg: 15, checkInBaggagePieces: 1,
  },
];
