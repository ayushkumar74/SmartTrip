import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Armchair, Briefcase, Plane, Utensils, Check, AlertTriangle, Loader2, Users, Info, ShieldCheck, X } from 'lucide-react';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useSettings } from '../context/SettingsContext';
import { flightService } from '../services/flight.service';

const CABIN_ROWS = [
  { row: 1, exit: false, extraLegroom: true, label: 'Front Row', price: 699 },
  { row: 2, exit: false, extraLegroom: false, label: 'Forward', price: 499 },
  { row: 3, exit: false, extraLegroom: false, label: 'Forward', price: 499 },
  { row: 4, exit: false, extraLegroom: false, label: 'Forward', price: 499 },
  { row: 5, exit: false, extraLegroom: false, label: 'Standard', price: 399 },
  { row: 6, exit: false, extraLegroom: false, label: 'Standard', price: 399 },
  { row: 7, exit: false, extraLegroom: false, label: 'Standard', price: 399 },
  { row: 8, exit: false, extraLegroom: false, label: 'Standard', price: 399 },
  { row: 9, exit: false, extraLegroom: false, label: 'Standard', price: 399 },
  { row: 10, exit: false, extraLegroom: false, label: 'Standard', price: 399 },
  { row: 11, exit: true, extraLegroom: true, label: 'Exit Row', price: 799 },
  { row: 12, exit: true, extraLegroom: true, label: 'Exit Row', price: 799 },
  { row: 13, exit: false, extraLegroom: false, label: 'Standard', price: 350 },
  { row: 14, exit: false, extraLegroom: false, label: 'Standard', price: 350 },
  { row: 15, exit: false, extraLegroom: false, label: 'Standard', price: 350 },
  { row: 16, exit: false, extraLegroom: false, label: 'Standard', price: 250 },
  { row: 17, exit: false, extraLegroom: false, label: 'Standard', price: 250 },
  { row: 18, exit: false, extraLegroom: false, label: 'Standard', price: 250 },
  { row: 19, exit: false, extraLegroom: false, label: 'Standard', price: 250 },
  { row: 20, exit: false, extraLegroom: false, label: 'Aft Cabin', price: 250 },
];

const OCCUPIED_SEATS = new Set([
  '1C', '2A', '2D', '3B', '4F', '5A', '7C', '8E', '10B',
  '11C', '12D', '14A', '15F', '17C', '18B', '20E'
]);

const baggageOptions = [
  [0, 'No extra baggage', 0],
  [5, '+5 kg', 600],
  [10, '+10 kg', 1000],
  [15, '+15 kg', 1400],
];

const mealOptions = [
  ['NONE', 'No meal', 0, ''],
  ['VEG_SANDWICH', 'Veg Sandwich', 180, 'Vegetarian'],
  ['VEG_BIRYANI', 'Veg Biryani', 280, 'Vegetarian'],
  ['VEG_MEAL', 'Veg Meal', 320, 'Vegetarian'],
  ['CHICKEN_MEAL', 'Chicken Meal', 420, 'Non-vegetarian'],
  ['NON_VEG_SANDWICH', 'Non-Veg Sandwich', 260, 'Non-vegetarian'],
  ['JAIN_MEAL', 'Jain Meal', 320, 'Special Diet'],
  ['GLUTEN_FREE', 'Gluten-Free', 350, 'Special Diet'],
  ['WATER', 'Water', 40, 'Beverages'],
  ['TEA_COFFEE', 'Tea/Coffee', 90, 'Beverages'],
];

const seatPriceFor = (seat) => {
  if (!seat) return 0;
  const rowNum = parseInt(seat, 10);
  const matched = CABIN_ROWS.find((r) => r.row === rowNum);
  return matched ? matched.price : 350;
};

const getSeatType = (seat) => {
  if (!seat) return '';
  const letter = seat.slice(-1).toUpperCase();
  if (['A', 'F'].includes(letter)) return 'Window';
  if (['B', 'E'].includes(letter)) return 'Middle';
  if (['C', 'D'].includes(letter)) return 'Aisle';
  return '';
};

const getSeatCategory = (seat) => {
  if (!seat) return '';
  const rowNum = parseInt(seat, 10);
  const matched = CABIN_ROWS.find((r) => r.row === rowNum);
  if (matched?.exit) return 'Exit Row (Extra Legroom)';
  if (matched?.extraLegroom) return 'Front Row (Extra Legroom)';
  if (matched && matched.price >= 450) return 'Preferred Forward';
  return 'Standard Economy';
};

function OptionCard({
  selected,
  onClick,
  title,
  detail,
  price,
  currency,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative text-left rounded-xl border p-4 transition-all duration-200 ${
        selected
          ? 'border-brand-500 bg-brand-50/50 shadow-sm ring-1 ring-brand-500'
          : 'border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50'
      }`}
    >
      {selected && (
        <div className="absolute top-3 right-3 w-5 h-5 bg-brand-500 rounded-full flex items-center justify-center">
          <Check
            className="w-3 h-3 text-white"
            strokeWidth={3}
          />
        </div>
      )}

      <div className="flex flex-col pr-6">
        <span
          className={`text-sm font-bold ${
            selected
              ? 'text-brand-900'
              : 'text-slate-900'
          }`}
        >
          {title}
        </span>

        <span
          className={`text-xs mt-0.5 font-medium ${
            selected
              ? 'text-brand-600'
              : 'text-slate-500'
          }`}
        >
          {price
            ? `+ ${currency(price)}`
            : 'Included'}
        </span>
      </div>

      {detail && (
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-2">
          {detail}
        </span>
      )}
    </button>
  );
}

export default function FlightAddons() {
  const { id } = useParams();
  const { formatMoney } = useSettings();
  const navigate = useNavigate();
  const { state } = useLocation();

  const loadDraft = () => {
    try {
      const raw = sessionStorage.getItem(`smarttrip_flight_draft_${id}`);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('[FlightAddons] Error reading draft from sessionStorage', e);
      return null;
    }
  };

  const draft = loadDraft();
  const [flight, setFlight] = useState(state?.flight || draft?.flight || null);
  const [loadingFlight, setLoadingFlight] = useState(!flight);
  const [passenger, setPassenger] = useState(state?.passenger || draft?.passenger || draft?.passengers?.[0] || null);
  const [passengers, setPassengers] = useState(state?.passengers || draft?.passengers || (passenger ? [passenger] : []));
  const [selectedFare, setSelectedFare] = useState(state?.selectedFare || draft?.selectedFare || null);
  const searchContext = state?.searchContext || draft?.searchContext || null;

  const [activePassengerIndex, setActivePassengerIndex] = useState(0);
  const [selectedSeats, setSelectedSeats] = useState(() => {
    if (state?.addOns?.passengerSeats) return { ...state.addOns.passengerSeats };
    if (draft?.addOns?.passengerSeats) return { ...draft.addOns.passengerSeats };
    if (state?.addOns?.seat) return { 0: state.addOns.seat };
    if (draft?.addOns?.seat) return { 0: draft.addOns.seat };
    return {};
  });
  const [hoverSeat, setHoverSeat] = useState('');
  const [extraBaggageKg, setExtraBaggageKg] = useState(state?.addOns?.extraBaggageKg || draft?.addOns?.extraBaggageKg || 0);
  const [meal, setMeal] = useState(state?.addOns?.meal || draft?.addOns?.meal || 'NONE');
  const [activeMealTab, setActiveMealTab] = useState('Vegetarian');

  const getPassengerName = (p, idx) => {
    if (!p) return `Traveller ${idx + 1}`;
    if (p.name) return p.name;
    const full = `${p.title ? p.title + ' ' : ''}${p.firstName || ''} ${p.lastName || ''}`.trim();
    return full || `Traveller ${idx + 1}`;
  };

  const handleSeatClick = (seatCode, isOccupied) => {
    if (isOccupied) return;

    setSelectedSeats((prev) => {
      const next = { ...prev };
      // If clicking already selected seat for active passenger, deselect it
      if (next[activePassengerIndex] === seatCode) {
        delete next[activePassengerIndex];
        return next;
      }

      // Check if another passenger already has this seat
      const otherPassengerIdx = Object.keys(next).find(
        (idx) => Number(idx) !== activePassengerIndex && next[idx] === seatCode
      );
      if (otherPassengerIdx !== undefined) {
        return prev;
      }

      // Assign to active passenger
      next[activePassengerIndex] = seatCode;
      return next;
    });

    // Auto-advance to next unassigned passenger if any
    const nextUnassigned = passengers.findIndex((_, idx) => idx !== activePassengerIndex && !selectedSeats[idx]);
    if (nextUnassigned !== -1 && !selectedSeats[activePassengerIndex]) {
      setActivePassengerIndex(nextUnassigned);
    }
  };

  const handleRemoveSeat = (passengerIdx) => {
    setSelectedSeats((prev) => {
      const next = { ...prev };
      delete next[passengerIdx];
      return next;
    });
  };

  useEffect(() => {
    if (!flight && id) {
      setLoadingFlight(true);
      flightService.getFlightDetails(id)
        .then((data) => {
          if (data?.data?.flight) {
            setFlight(data.data.flight);
          }
        })
        .catch((err) => console.error('[FlightAddons] Failed to load flight details:', err))
        .finally(() => setLoadingFlight(false));
    }
  }, [id, flight]);

  if (loadingFlight) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[60vh] gap-3">
        <Loader2 className="h-10 w-10 text-brand-600 animate-spin" />
        <p className="text-sm font-bold text-slate-500">Loading flight details...</p>
      </div>
    );
  }

  if (!passenger || !flight) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="bg-surface border border-theme-border rounded-2xl p-8 shadow-sm">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-black text-primary mb-2">Passenger Details Required</h2>
          <p className="text-secondary text-sm mb-6">
            Please provide passenger information before selecting flight extras.
          </p>
          <Button
            onClick={() => navigate(`/flights/${encodeURIComponent(id)}/passenger`)}
            className="font-bold text-xs uppercase tracking-widest px-6 py-3 rounded-full"
          >
            Enter Passenger Details
          </Button>
        </div>
      </div>
    );
  }

  const selectedMeal =
    mealOptions.find(([value]) => value === meal) ||
    mealOptions[0];

  const baggagePrice =
    baggageOptions.find(
      ([kg]) => kg === extraBaggageKg
    )?.[2] || 0;

  const totalSeatPrice = Object.values(selectedSeats).reduce((sum, s) => sum + seatPriceFor(s), 0);
  const seatString = Object.values(selectedSeats).filter(Boolean).join(', ');
  const seatPrice = totalSeatPrice;
  const mealPrice = selectedMeal[2];

  const addOnsTotal =
    seatPrice +
    baggagePrice +
    mealPrice;

  const formatBaggage = (kg, pieces, fallback = 'See fare rules') => {
    const hasKg = kg !== undefined && kg !== null && kg !== '';
    const hasPieces = pieces !== undefined && pieces !== null && pieces !== '' && pieces !== 'undefined';
    if (hasKg && hasPieces) {
      const p = Number(pieces);
      return `${kg} kg / ${pieces} piece${p > 1 ? 's' : ''}`;
    }
    if (hasKg) {
      return `${kg} kg`;
    }
    if (hasPieces) {
      const p = Number(pieces);
      return `${pieces} piece${p > 1 ? 's' : ''}`;
    }
    return fallback;
  };

  const includedCabin = formatBaggage(
    flight.cabinBaggageKg,
    flight.cabinBaggagePieces,
    flight.baggage || 'See fare rules'
  );

  const includedCheckIn = formatBaggage(
    flight.checkInBaggageKg,
    flight.checkInBaggagePieces,
    'See fare rules'
  );

  const currency = (amount) =>
    formatMoney(amount, flight.currency);

  const continueToReview = () => {
    const addOnsData = {
      seat: seatString,
      passengerSeats: selectedSeats,
      seatType: Object.values(selectedSeats).map(s => `${s} (${getSeatType(s)})`).join(', '),
      extraBaggageKg,
      meal,
      mealName: selectedMeal[1] || 'No meal',
      addOnsTotal,
      includedCabin,
      includedCheckIn,
      seatPrice: totalSeatPrice,
      baggagePrice,
      mealPrice,
      isDemoSeatMap: true,
    };

    try {
      const current = loadDraft() || {};
      sessionStorage.setItem(
        `smarttrip_flight_draft_${id}`,
        JSON.stringify({
          ...current,
          flight,
          passenger,
          passengers,
          selectedFare,
          addOns: addOnsData,
          searchContext,
        })
      );
    } catch (e) {
      console.warn('[FlightAddons] Error saving draft to sessionStorage', e);
    }

    navigate(
      `/flights/${encodeURIComponent(id)}/review`,
      {
        state: {
          passenger,
          passengers,
          flight,
          selectedFare,
          addOns: addOnsData,
          searchContext,
        },
      }
    );
  };

  const mealCategories = [
    'Vegetarian',
    'Non-vegetarian',
    'Special Diet',
    'Beverages',
  ];

  return (
    <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 lg:px-8">

      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
          Choose flight extras
        </h1>

        <p className="text-sm text-slate-500 font-medium mt-1.5">
          Personalize your journey. Additional services are subject to availability.
        </p>
      </div>

      <div className="space-y-6">

        {/* SEAT SELECTION */}
        <Card className="overflow-hidden border-slate-200 shadow-sm">
          <div className="bg-white dark:bg-slate-900 px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-brand-50 text-brand-600 dark:bg-brand-950/40 dark:text-brand-400 rounded-xl">
                <Armchair className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Aircraft Seat Selection
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                    Demo Aircraft Layout
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Select your preferred seats for all travellers on flight {flight.flightNumber || flight.flightId || ''}
                </p>
              </div>
            </div>

            {/* Quick summary chip */}
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Seat Extras
              </span>
              <span className="text-base font-black text-brand-600 dark:text-brand-400">
                {totalSeatPrice > 0 ? currency(totalSeatPrice) : 'Included / Free'}
              </span>
            </div>
          </div>

          {/* Demo disclaimer banner */}
          <div className="bg-amber-50/80 dark:bg-amber-950/30 border-b border-amber-200/60 dark:border-amber-900/50 px-6 py-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Illustrative seat map — preview only:</span> Live airline seat reservation is not supported by the sandbox GDS. Seat selections are recorded as travel preferences for review and will not guarantee airline seat assignments.
            </div>
          </div>

          <div className="p-6 sm:p-8 bg-slate-50/60 dark:bg-slate-950/40">
            {/* Multi-passenger Selector Tabs */}
            {passengers.length > 1 && (
              <div className="mb-8">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Select traveller to assign seat:
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {passengers.map((p, idx) => {
                    const assignedSeat = selectedSeats[idx];
                    const isActive = activePassengerIndex === idx;
                    return (
                      <button
                        key={`pass_tab_${idx}`}
                        type="button"
                        onClick={() => setActivePassengerIndex(idx)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                          isActive
                            ? 'bg-brand-600 text-white border-brand-600 shadow-sm ring-2 ring-brand-500/30'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-300'
                        }`}
                      >
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                          isActive ? 'bg-white text-brand-600' : 'bg-slate-100 dark:bg-slate-700 text-slate-600'
                        }`}>
                          P{idx + 1}
                        </span>
                        <span>{getPassengerName(p, idx)}</span>
                        {assignedSeat ? (
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            isActive ? 'bg-brand-700 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            Seat {assignedSeat}
                          </span>
                        ) : (
                          <span className={`text-[10px] italic ${isActive ? 'text-brand-200' : 'text-slate-400'}`}>
                            (No seat)
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cabin Legend */}
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-8 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded border border-slate-300 bg-white dark:bg-slate-800 dark:border-slate-600" />
                Standard
              </span>
              <span className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded border border-indigo-300 bg-indigo-50 dark:bg-indigo-950/50" />
                Front Row ({currency(699)})
              </span>
              <span className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded border border-amber-300 bg-amber-50 dark:bg-amber-950/50" />
                Exit Row ({currency(799)})
              </span>
              <span className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded bg-brand-600 shadow-sm" />
                Selected (Active)
              </span>
              {passengers.length > 1 && (
                <span className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded bg-slate-700 text-white text-[8px] flex items-center justify-center font-black">P2</div>
                  Other Traveller
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded bg-slate-200 dark:bg-slate-700/60" />
                Occupied
              </span>
            </div>

            {/* Aircraft Fuselage Container (Scrollable Cabin Viewport) */}
            <div className="relative max-w-[460px] mx-auto pb-4">
              <div className="max-h-[560px] overflow-y-auto overflow-x-hidden px-2 py-2 rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/60 shadow-inner">
                {/* Aircraft Nose & Cockpit */}
                <div className="relative pt-6 pb-4 px-6 rounded-t-[140px] bg-gradient-to-b from-slate-200 via-slate-100 to-white dark:from-slate-800 dark:via-slate-850 dark:to-slate-900 border-t-2 border-x-2 border-slate-300 dark:border-slate-700 shadow-sm text-center">
                  <div className="flex justify-center items-center gap-3 mb-2">
                    <div className="w-8 h-4 rounded-tl-xl rounded-br-sm bg-slate-900 dark:bg-slate-950 border border-slate-600 shadow-inner -rotate-6" />
                    <div className="w-8 h-4 rounded-tr-xl rounded-bl-sm bg-slate-900 dark:bg-slate-950 border border-slate-600 shadow-inner rotate-6" />
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400 dark:text-slate-500">
                    Cockpit • Forward Cabin
                  </div>
                  {/* Front Galley / Lavatory Indicator */}
                  <div className="mt-4 pt-3 border-t border-dashed border-slate-200 dark:border-slate-700/60 flex items-center justify-around text-[10px] font-bold text-slate-400">
                    <span>WC Lavatory</span>
                    <span className="text-slate-300">|</span>
                    <span>Galley / Service</span>
                    <span className="text-slate-300">|</span>
                    <span>WC Lavatory</span>
                  </div>
                </div>

                {/* Main Fuselage & Seat Grid */}
                <div className="bg-white dark:bg-slate-900 border-x-2 border-slate-300 dark:border-slate-700 px-3 sm:px-6 py-5 relative">
                  {/* Column Letters Header */}
                  <div className="grid grid-cols-[repeat(3,1fr)_36px_repeat(3,1fr)] gap-1.5 sm:gap-2 mb-3 text-center text-xs font-black text-slate-400">
                    <div>A<span className="block text-[8px] font-medium text-slate-400">Window</span></div>
                    <div>B<span className="block text-[8px] font-medium text-slate-400">Middle</span></div>
                    <div>C<span className="block text-[8px] font-medium text-slate-400">Aisle</span></div>
                    <div className="text-[9px] uppercase tracking-wider text-slate-300 pt-1">Row</div>
                    <div>D<span className="block text-[8px] font-medium text-slate-400">Aisle</span></div>
                    <div>E<span className="block text-[8px] font-medium text-slate-400">Middle</span></div>
                    <div>F<span className="block text-[8px] font-medium text-slate-400">Window</span></div>
                  </div>

                  {/* Seat Rows Loop */}
                  <div className="space-y-2.5">
                    {CABIN_ROWS.map(({ row, exit, extraLegroom, price }) => {
                      const renderSeat = (seatCode) => {
                        const isOccupied = OCCUPIED_SEATS.has(seatCode);
                        const assignedPassengerIdx = Object.keys(selectedSeats).find(
                          (idx) => selectedSeats[idx] === seatCode
                        );
                        const isSelectedByActive = selectedSeats[activePassengerIndex] === seatCode;
                        const isSelectedByOther = assignedPassengerIdx !== undefined && !isSelectedByActive;
                        const seatType = getSeatType(seatCode);
                        const category = getSeatCategory(seatCode);

                        let buttonClasses = 'h-11 sm:h-12 w-full rounded-t-xl rounded-b-md border-2 text-[10px] font-black flex flex-col items-center justify-center transition-all duration-150 relative focus:outline-none focus:ring-2 focus:ring-brand-500 ';

                        if (isOccupied) {
                          buttonClasses += 'bg-slate-100 text-slate-300 dark:bg-slate-800/40 dark:text-slate-600 border-slate-200 dark:border-slate-800 cursor-not-allowed';
                        } else if (isSelectedByActive) {
                          buttonClasses += 'bg-brand-600 text-white border-brand-700 shadow-md ring-2 ring-brand-400/60 scale-[1.04] z-10';
                        } else if (isSelectedByOther) {
                          buttonClasses += 'bg-slate-700 text-white border-slate-800 shadow-sm z-10 cursor-not-allowed';
                        } else if (exit) {
                          buttonClasses += 'bg-amber-50/80 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200 border-amber-300 hover:border-amber-500 hover:bg-amber-100';
                        } else if (extraLegroom) {
                          buttonClasses += 'bg-indigo-50/80 text-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-200 border-indigo-200 hover:border-indigo-400 hover:bg-indigo-100';
                        } else {
                          buttonClasses += 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-brand-400 hover:bg-brand-50';
                        }

                        const ariaDescription = `${seatCode}, ${seatType}, ${category}, ${currency(price)}, ${
                          isOccupied ? 'Occupied' : isSelectedByActive ? 'Selected by current traveller' : isSelectedByOther ? 'Selected by other traveller' : 'Available'
                        }`;

                        return (
                          <div
                            key={seatCode}
                            className="relative"
                            onMouseEnter={() => !isOccupied && setHoverSeat(seatCode)}
                            onMouseLeave={() => setHoverSeat('')}
                          >
                            <button
                              type="button"
                              disabled={isOccupied || isSelectedByOther}
                              onClick={() => handleSeatClick(seatCode, isOccupied)}
                              aria-label={ariaDescription}
                              className={buttonClasses}
                            >
                              {isSelectedByActive ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                                  <span className="text-[8px] font-bold text-brand-100">{seatCode}</span>
                                </>
                              ) : isSelectedByOther ? (
                                <>
                                  <span className="text-[9px] font-black">P{Number(assignedPassengerIdx) + 1}</span>
                                  <span className="text-[8px] text-slate-300">{seatCode}</span>
                                </>
                              ) : isOccupied ? (
                                <span className="text-[9px] text-slate-300 dark:text-slate-600">✕</span>
                              ) : (
                                <>
                                  <span className="text-[10px]">{seatCode.slice(-1)}</span>
                                  <span className="text-[8px] opacity-75 font-normal">₹{price}</span>
                                </>
                              )}
                            </button>

                            {/* Hover Tooltip */}
                            {!isOccupied && !isSelectedByOther && hoverSeat === seatCode && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max bg-slate-900 text-white text-xs px-3 py-2 rounded-xl shadow-xl z-50 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                                <div className="font-black text-sm">Seat {seatCode}</div>
                                <div className="text-[10px] text-slate-300 font-medium">{seatType} • {category}</div>
                                <div className="text-brand-300 font-bold mt-0.5">{currency(price)}</div>
                                <div className="text-[9px] text-amber-300 mt-1">
                                  {isSelectedByActive ? 'Click to deselect' : `Click to assign to ${getPassengerName(passengers[activePassengerIndex], activePassengerIndex)}`}
                                </div>
                                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900" />
                              </div>
                            )}
                          </div>
                        );
                      };

                      return (
                        <div key={row} className="relative group/row">
                          {exit && (
                            <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded px-2 py-0.5 mb-1.5">
                              <span>◄ Exit Door</span>
                              <span>Emergency Exit Row • Extra Legroom</span>
                              <span>Exit Door ►</span>
                            </div>
                          )}

                          <div className="grid grid-cols-[repeat(3,1fr)_36px_repeat(3,1fr)] gap-1.5 sm:gap-2 items-center">
                            {['A', 'B', 'C'].map((letter) => renderSeat(`${row}${letter}`))}
                            <div className="text-center text-xs font-black text-slate-400 dark:text-slate-500 select-none py-1">
                              {row}
                            </div>
                            {['D', 'E', 'F'].map((letter) => renderSeat(`${row}${letter}`))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Aircraft Aft & Tail */}
                <div className="pt-4 pb-6 px-6 rounded-b-[48px] bg-gradient-to-t from-slate-200 via-slate-100 to-white dark:from-slate-800 dark:via-slate-850 dark:to-slate-900 border-b-2 border-x-2 border-slate-300 dark:border-slate-700 shadow-sm text-center">
                  <div className="flex items-center justify-around text-[10px] font-bold text-slate-400 pb-2 border-b border-dashed border-slate-200 dark:border-slate-700/60 mb-2">
                    <span>WC Lavatory</span>
                    <span className="text-slate-300">|</span>
                    <span>Rear Galley</span>
                    <span className="text-slate-300">|</span>
                    <span>WC Lavatory</span>
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                    Aft Cabin • Aircraft Tail
                  </div>
                </div>
              </div>
            </div>

            {/* Selected Seats Summary Bar */}
            <div data-testid="selected-seats-summary" className="mt-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Selected Cabin Seats
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {Object.keys(selectedSeats).length} of {passengers.length} traveller{passengers.length > 1 ? 's' : ''} assigned
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Total Seat Cost</span>
                  <span className="text-xl font-black text-brand-600 dark:text-brand-400">
                    {totalSeatPrice > 0 ? currency(totalSeatPrice) : 'Included / ₹0'}
                  </span>
                </div>
              </div>

              {/* Per-traveller seat list */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-3">
                {passengers.map((p, idx) => {
                  const assignedSeat = selectedSeats[idx];
                  return (
                    <div key={`summary_p_${idx}`} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-[10px] flex items-center justify-center">
                          P{idx + 1}
                        </span>
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white">{getPassengerName(p, idx)}</span>
                          <span className="text-slate-400 text-[11px] ml-1.5">({p.type || 'Adult'})</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {assignedSeat ? (
                          <>
                            <div className="text-right">
                              <span className="font-black text-sm text-slate-900 dark:text-white">Seat {assignedSeat}</span>
                              <span className="text-[10px] text-slate-500 block">
                                {getSeatType(assignedSeat)} • {getSeatCategory(assignedSeat)} ({currency(seatPriceFor(assignedSeat))})
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveSeat(idx)}
                              title="Remove seat selection"
                              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-red-500 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActivePassengerIndex(idx)}
                            className="text-brand-600 hover:underline font-bold text-xs"
                          >
                            + Choose seat
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        {/* BAGGAGE */}

        <Card className="border-slate-200 shadow-sm">

          <div className="bg-white px-6 py-5 border-b border-slate-100 flex items-center gap-3">

            <div className="p-2 bg-brand-50 text-brand-600 rounded-lg">
              <Briefcase className="w-5 h-5" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Baggage allowance
              </h2>

              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Included allowance and extra options
              </p>
            </div>

          </div>

          <div className="p-6">

            <div className="grid sm:grid-cols-2 gap-4 mb-8">

              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5">

                <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-2">
                  Cabin baggage
                </div>

                <div className="font-bold text-slate-900 flex items-center gap-2 text-sm">

                  <Briefcase className="w-4 h-4 text-slate-400" />

                  {includedCabin}

                </div>

              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5">

                <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-2">
                  Check-in baggage
                </div>

                <div className="font-bold text-slate-900 flex items-center gap-2 text-sm">

                  <Briefcase className="w-4 h-4 text-slate-400" />

                  {includedCheckIn}

                </div>

              </div>

            </div>

            <div>

              <h3 className="text-sm font-bold text-slate-900 mb-3">
                Extra check-in baggage
              </h3>

              <div className="grid sm:grid-cols-4 gap-3">

                {baggageOptions.map(
                  ([kg, title, price]) => (

                    <OptionCard
                      key={kg}
                      selected={
                        extraBaggageKg === kg
                      }
                      onClick={() =>
                        setExtraBaggageKg(kg)
                      }
                      title={title}
                      price={price}
                      currency={currency}
                    />

                  )
                )}

              </div>

            </div>

          </div>

        </Card>

        {/* MEALS */}

        <Card className="border-slate-200 shadow-sm overflow-hidden">

          <div className="bg-white px-6 py-5 border-b border-slate-100 flex items-center gap-3">

            <div className="p-2 bg-brand-50 text-brand-600 rounded-lg">
              <Utensils className="w-5 h-5" />
            </div>

            <div>

              <h2 className="text-lg font-bold text-slate-900">
                Meal & Beverage
              </h2>

              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Choose from available options for your journey
              </p>

            </div>

          </div>

          <div className="p-6">

            <div className="flex overflow-x-auto no-scrollbar gap-2 mb-6 pb-2">

              {mealCategories.map(
                (cat) => (

                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setActiveMealTab(cat)
                    }
                    className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-all duration-200 ${
                      activeMealTab === cat
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>

                )
              )}

            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">

              {mealOptions
                .filter(
                  ([, , , group]) =>
                    group === activeMealTab
                )
                .map(
                  ([value, title, price]) => (

                    <OptionCard
                      key={value}
                      selected={
                        meal === value
                      }
                      onClick={() =>
                        setMeal(value)
                      }
                      title={title}
                      price={price}
                      currency={currency}
                    />

                  )
                )}

            </div>

            <div className="mt-8 pt-6 border-t border-slate-100">

              <h3 className="text-sm font-bold text-slate-900 mb-3">
                Don't need a meal?
              </h3>

              <div className="max-w-xs">

                <OptionCard
                  selected={
                    meal === 'NONE'
                  }
                  onClick={() =>
                    setMeal('NONE')
                  }
                  title="No meal included"
                  price={0}
                  currency={currency}
                />

              </div>

            </div>

          </div>

        </Card>

        {/* ADD-ONS SUMMARY */}

        <Card className="border-slate-200 shadow-sm mt-8 bg-slate-900 text-white">

          <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">

            <div className="w-full sm:w-auto">

              <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-4">
                Add-ons Summary
              </h3>

              <div className="space-y-2 mb-4 w-full sm:min-w-[240px]">

                <div className="flex justify-between items-center text-sm font-medium">

                  <span className="text-slate-300">
                    Seat {seatString ? `(${seatString})` : ''}
                  </span>

                  <span className="text-white">
                    {currency(seatPrice)}
                  </span>

                </div>

                <div className="flex justify-between items-center text-sm font-medium">

                  <span className="text-slate-300">
                    Extra Baggage{' '}
                    {extraBaggageKg
                      ? `(+${extraBaggageKg}kg)`
                      : ''}
                  </span>

                  <span className="text-white">
                    {currency(baggagePrice)}
                  </span>

                </div>

                <div className="flex justify-between items-center text-sm font-medium">

                  <span className="text-slate-300">
                    Meal{' '}
                    {meal !== 'NONE'
                      ? `(${selectedMeal[1]})`
                      : ''}
                  </span>

                  <span className="text-white">
                    {currency(mealPrice)}
                  </span>

                </div>

              </div>

              <div className="pt-3 border-t border-slate-700 flex justify-between items-center">

                <span className="font-bold text-slate-200">
                  Total Add-ons
                </span>

                <span className="text-2xl font-black text-white">
                  {currency(addOnsTotal)}
                </span>

              </div>

            </div>

            <div className="w-full sm:w-auto flex flex-col gap-3 sm:items-end">

              <Button
                type="button"
                onClick={continueToReview}
                className="w-full sm:w-auto py-3 px-8 bg-brand-500 hover:bg-brand-400 text-white font-bold rounded-xl shadow-lg transition-colors"
              >
                Continue to Review
              </Button>

              <button
                type="button"
                onClick={() =>
                  navigate(-1)
                }
                className="text-sm font-semibold text-slate-400 hover:text-white transition-colors"
              >
                Back to passenger details
              </button>

            </div>

          </div>

        </Card>

      </div>
    </div>
  );
}
