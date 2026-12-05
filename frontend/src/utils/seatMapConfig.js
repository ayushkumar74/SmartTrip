export const AIRCRAFT_CABIN_CONFIG = {
  model: 'Airbus A320neo · 3-3 Economy',
  leftColumns: ['A', 'B', 'C'],
  rightColumns: ['D', 'E', 'F'],
  baseEconomyPrice: 250,
  wingsRowRange: [9, 14],
  rows: [
    { row: 1, exit: false, extraLegroom: true, tier: 'front', price: 699 },
    { row: 2, exit: false, extraLegroom: false, tier: 'preferred', price: 499 },
    { row: 3, exit: false, extraLegroom: false, tier: 'preferred', price: 499 },
    { row: 4, exit: false, extraLegroom: false, tier: 'preferred', price: 499 },
    { row: 5, exit: false, extraLegroom: false, tier: 'standard', price: 399 },
    { row: 6, exit: false, extraLegroom: false, tier: 'standard', price: 399 },
    { row: 7, exit: false, extraLegroom: false, tier: 'standard', price: 399 },
    { row: 8, exit: false, extraLegroom: false, tier: 'standard', price: 399 },
    { row: 9, exit: false, extraLegroom: false, tier: 'standard', price: 399 },
    { row: 10, exit: false, extraLegroom: false, tier: 'standard', price: 399 },
    { row: 11, exit: true, extraLegroom: true, tier: 'exit', price: 799 },
    { row: 12, exit: true, extraLegroom: true, tier: 'exit', price: 799 },
    { row: 13, exit: false, extraLegroom: false, tier: 'standard', price: 350 },
    { row: 14, exit: false, extraLegroom: false, tier: 'standard', price: 350 },
    { row: 15, exit: false, extraLegroom: false, tier: 'standard', price: 350 },
    { row: 16, exit: false, extraLegroom: false, tier: 'aft', price: 250 },
    { row: 17, exit: false, extraLegroom: false, tier: 'aft', price: 250 },
    { row: 18, exit: false, extraLegroom: false, tier: 'aft', price: 250 },
    { row: 19, exit: false, extraLegroom: false, tier: 'aft', price: 250 },
    { row: 20, exit: false, extraLegroom: false, tier: 'aft', price: 250 },
  ],
};

export const OCCUPIED_SEATS = new Set([
  '1C', '2A', '2D', '3B', '4F', '5A', '7C', '8E', '10B',
  '11C', '12D', '14A', '15F', '17C', '18B', '20E',
]);

export const UNAVAILABLE_SEATS = new Set([
  '11E', '20A', '20F',
]);

export const ROW_CONFIG_MAP = new Map(AIRCRAFT_CABIN_CONFIG.rows.map((r) => [r.row, r]));

export const seatPriceFor = (seat) => {
  if (!seat) return 0;
  const rowNum = parseInt(seat, 10);
  return ROW_CONFIG_MAP.get(rowNum)?.price ?? 350;
};

export const getSeatType = (seat) => {
  if (!seat) return '';
  const letter = seat.slice(-1).toUpperCase();
  if (['A', 'F'].includes(letter)) return 'Window';
  if (['B', 'E'].includes(letter)) return 'Middle';
  if (['C', 'D'].includes(letter)) return 'Aisle';
  return '';
};

export const getSeatCategory = (seat) => {
  if (!seat) return '';
  const rowNum = parseInt(seat, 10);
  const matched = ROW_CONFIG_MAP.get(rowNum);
  if (matched?.exit) return 'Exit Row (Extra Legroom)';
  if (matched?.extraLegroom) return 'Front Row (Extra Legroom)';
  if (matched?.tier === 'preferred') return 'Preferred Forward';
  if (matched?.tier === 'aft') return 'Aft Cabin Economy';
  return 'Standard Economy';
};

export function computeSeatPricingBreakdown(selectedSeats = {}) {
  const assignedCodes = Object.values(selectedSeats).filter(Boolean);
  let baseSeatCharge = 0;
  let premiumExitSurcharge = 0;
  let totalSeatCost = 0;

  for (const code of assignedCodes) {
    const price = seatPriceFor(code);
    const rowNum = parseInt(code, 10);
    const rowCfg = ROW_CONFIG_MAP.get(rowNum);
    totalSeatCost += price;
    if (rowCfg?.exit || rowCfg?.extraLegroom || rowCfg?.tier === 'preferred') {
      const basePortion = AIRCRAFT_CABIN_CONFIG.baseEconomyPrice;
      baseSeatCharge += basePortion;
      premiumExitSurcharge += Math.max(0, price - basePortion);
    } else {
      baseSeatCharge += price;
    }
  }

  return {
    assignedCount: assignedCodes.length,
    baseSeatCharge,
    premiumExitSurcharge,
    totalSeatCost,
  };
}
