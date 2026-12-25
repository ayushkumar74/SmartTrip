import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Briefcase, Utensils, Check, AlertTriangle, Loader2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useSettings } from '../context/SettingsContext';
import { flightService } from '../services/flight.service';
import AircraftSeatMap from '../components/flights/AircraftSeatMap';
import AirlineLogo from '../components/flights/AirlineLogo';
import {
  seatPriceFor,
  mealPriceFor,
  getSeatType,
  computeSeatPricingBreakdown,
  reconcileSelectedFare,
  EXTRA_BAGGAGE_PRICES,
} from '../utils/seatMapConfig';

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

function OptionCard({ selected, onClick, title, detail, price, currency, includedText }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative text-left rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
        selected
          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 shadow-sm ring-1 ring-brand-500'
          : 'border-theme-border bg-surface hover:border-brand-400 hover:bg-elevated'
      }`}
    >
      {selected && (
        <div className="absolute top-3 right-3 w-5 h-5 bg-brand-600 rounded-full flex items-center justify-center">
          <Check className="w-3 h-3 text-white" strokeWidth={3} />
        </div>
      )}

      <div className="flex flex-col pr-6">
        <span className={`text-sm font-bold ${selected ? 'text-accent' : 'text-primary'}`}>
          {title}
        </span>

        <span className={`text-xs mt-0.5 font-medium ${selected ? 'text-accent' : 'text-secondary'}`}>
          {price ? `+ ${currency(price)}` : includedText}
        </span>
      </div>

      {detail && (
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted mt-2">
          {detail}
        </span>
      )}
    </button>
  );
}

export default function FlightAddons() {
  const { id } = useParams();
  const { formatMoney, t } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state;
  const urlFareId = new URLSearchParams(location.search).get('fare');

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
  const [passenger] = useState(state?.passenger || draft?.passenger || draft?.passengers?.[0] || null);
  const [passengers] = useState(state?.passengers || draft?.passengers || (passenger ? [passenger] : []));
  const resolvedFare = React.useMemo(
    () => reconcileSelectedFare(flight, state?.selectedFare || draft?.selectedFare, urlFareId),
    [flight, state?.selectedFare, draft?.selectedFare, urlFareId]
  );
  const searchContext = state?.searchContext || draft?.searchContext || null;

  const [activePassengerIndex, setActivePassengerIndex] = useState(0);
  const [selectedSeats, setSelectedSeats] = useState(() => {
    if (state?.addOns?.passengerSeats) return { ...state.addOns.passengerSeats };
    if (draft?.addOns?.passengerSeats) return { ...draft.addOns.passengerSeats };
    if (state?.addOns?.seat) {
      const tokens = String(state.addOns.seat).split(',').map((s) => s.trim()).filter(Boolean);
      return Object.fromEntries(tokens.map((code, idx) => [idx, code]));
    }
    if (draft?.addOns?.seat) {
      const tokens = String(draft.addOns.seat).split(',').map((s) => s.trim()).filter(Boolean);
      return Object.fromEntries(tokens.map((code, idx) => [idx, code]));
    }
    return {};
  });
  const [extraBaggageKg, setExtraBaggageKg] = useState(state?.addOns?.extraBaggageKg || draft?.addOns?.extraBaggageKg || 0);
  const [meal, setMeal] = useState(state?.addOns?.meal || draft?.addOns?.meal || 'NONE');
  const [activeMealTab, setActiveMealTab] = useState('Vegetarian');
  const [occupiedSeats, setOccupiedSeats] = useState(flight?.occupiedSeats || []);
  const [unavailableSeats, setUnavailableSeats] = useState(flight?.unavailableSeats || []);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [seatConflictNotice, setSeatConflictNotice] = useState('');
  const selectedSeatsRef = React.useRef(selectedSeats);

  useEffect(() => {
    selectedSeatsRef.current = selectedSeats;
  }, [selectedSeats]);

  const refreshSeatMap = React.useCallback(async () => {
    if (!id) return;
    setLoadingSeats(true);
    try {
      const res = await flightService.getFlightSeats(id);
      const data = res?.data || res;
      const nextOccupied = Array.isArray(data?.occupiedSeats) ? data.occupiedSeats : [];
      const nextUnavailable = Array.isArray(data?.unavailableSeats) ? data.unavailableSeats : [];
      setOccupiedSeats(nextOccupied);
      setUnavailableSeats(nextUnavailable);

      const blockedSet = new Set([...nextOccupied, ...nextUnavailable].map((s) => String(s).toUpperCase()));
      const currentSeats = selectedSeatsRef.current || {};
      const conflicting = Object.entries(currentSeats).filter(([, code]) => blockedSet.has(String(code || '').toUpperCase()));
      if (conflicting.length > 0) {
        const codes = Array.from(new Set(conflicting.map(([, c]) => c)));
        setSelectedSeats((prev) => {
          const cleaned = { ...prev };
          for (const [idx] of conflicting) {
            delete cleaned[idx];
          }
          return cleaned;
        });
        setSeatConflictNotice(`Seat ${codes.join(', ')} has already been booked. Please select another available seat.`);
      }
    } catch (err) {
      console.warn('[FlightAddons] Failed to refresh seat occupancy:', err?.message || err);
    } finally {
      setLoadingSeats(false);
    }
  }, [id]);

  const handleSeatToggle = (seatCode, isBlocked) => {
    if (isBlocked) return;

    setSelectedSeats((prev) => {
      const next = { ...prev };
      if (next[activePassengerIndex] === seatCode) {
        delete next[activePassengerIndex];
        return next;
      }

      const otherPassengerIdx = Object.keys(next).find(
        (idx) => Number(idx) !== activePassengerIndex && next[idx] === seatCode
      );
      if (otherPassengerIdx !== undefined) {
        return prev;
      }

      next[activePassengerIndex] = seatCode;
      return next;
    });

    const nextUnassigned = passengers.findIndex(
      (_, idx) => idx !== activePassengerIndex && !selectedSeats[idx]
    );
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

  useEffect(() => {
    refreshSeatMap();
    const handleFocus = () => refreshSeatMap();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refreshSeatMap]);

  if (loadingFlight) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[60vh] gap-3">
        <Loader2 className="h-10 w-10 text-accent animate-spin" />
        <p className="text-sm font-bold text-secondary">{t('common.loading')}</p>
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
            {t('flights.details.continuePassenger')}
          </Button>
        </div>
      </div>
    );
  }

  const passengerCount = Math.max(1, passengers.length || 1);
  const activeFareId = resolvedFare?.id || 'saver';
  const selectedMeal = mealOptions.find(([value]) => value === meal) || mealOptions[0];
  const baggagePrice = EXTRA_BAGGAGE_PRICES[Number(extraBaggageKg || 0)] || 0;

  const orderedSeats = passengers.map((_, idx) => selectedSeats[idx]).filter(Boolean);
  const seatPricing = computeSeatPricingBreakdown(selectedSeats, activeFareId);
  const totalSeatPrice = seatPricing.totalSeatCost;
  const seatString = orderedSeats.join(', ');
  const effectiveMealUnitPrice = mealPriceFor(selectedMeal[0], activeFareId);
  const mealPrice = effectiveMealUnitPrice * passengerCount;
  const addOnsTotal = totalSeatPrice + baggagePrice + mealPrice;

  const formatBaggage = (kg, pieces, fallback = 'See fare rules') => {
    const hasKg = kg !== undefined && kg !== null && kg !== '';
    const hasPieces = pieces !== undefined && pieces !== null && pieces !== '' && pieces !== 'undefined';
    if (hasKg && hasPieces) {
      const p = Number(pieces);
      return `${kg} kg / ${pieces} piece${p > 1 ? 's' : ''}`;
    }
    if (hasKg) return `${kg} kg`;
    if (hasPieces) {
      const p = Number(pieces);
      return `${pieces} piece${p > 1 ? 's' : ''}`;
    }
    return fallback;
  };

  const includedCabin =
    resolvedFare?.cabinBaggage ||
    formatBaggage(flight.cabinBaggageKg, flight.cabinBaggagePieces, flight.baggage || 'See fare rules');

  const includedCheckIn =
    resolvedFare?.checkInBaggage ||
    formatBaggage(flight.checkInBaggageKg, flight.checkInBaggagePieces, 'See fare rules');

  const currency = (amount) => formatMoney(amount, flight.currency);
  const baseFarePerPassenger = Number(resolvedFare?.price ?? flight.price ?? 0);
  const totalBaseFare = baseFarePerPassenger * passengerCount;
  const taxesAndFees = 45;
  const estimatedGrandTotal = totalBaseFare + taxesAndFees + addOnsTotal;

  const continueToReview = () => {
    const addOnsData = {
      seat: seatString,
      passengerSeats: selectedSeats,
      seatType: orderedSeats.map((s) => `${s} (${getSeatType(s)}, ${currency(seatPriceFor(s, activeFareId))})`).join(', '),
      extraBaggageKg,
      meal,
      mealName: selectedMeal[1] || 'No meal',
      addOnsTotal,
      includedCabin,
      includedCheckIn,
      seatPrice: totalSeatPrice,
      baseSeatCharge: seatPricing.baseSeatCharge,
      premiumExitSurcharge: seatPricing.premiumExitSurcharge,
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
          selectedFare: resolvedFare,
          addOns: addOnsData,
          searchContext,
        })
      );
    } catch (e) {
      console.warn('[FlightAddons] Error saving draft to sessionStorage', e);
    }

    navigate(`/flights/${encodeURIComponent(id)}/review?fare=${encodeURIComponent(activeFareId)}`, {
      state: {
        passenger,
        passengers,
        flight,
        selectedFare: resolvedFare,
        addOns: addOnsData,
        searchContext,
      },
    });
  };

  const mealCategories = ['Vegetarian', 'Non-vegetarian', 'Special Diet', 'Beverages'];

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-3xl font-black text-primary tracking-tight">
          {t('addons.title')}
        </h1>
        <p className="text-sm text-secondary font-medium mt-1.5">
          {t('addons.subtitle')}
        </p>
      </div>

      {/* Selected Flight & Running Fare Bar */}
      <div className="mb-6 bg-surface border border-theme-border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5 min-w-0">
          <AirlineLogo
            logoUrl={flight.airlineLogoUrl}
            airlineCode={flight.airlineCode}
            airlineName={flight.airline}
            className="w-11 h-11 shrink-0"
          />
          <div className="min-w-0">
            <div className="font-bold text-primary text-base flex flex-wrap items-center gap-2">
              <span>{flight.airline || flight.airlineCode}</span>
              <span className="text-xs font-mono text-secondary bg-elevated px-2 py-0.5 rounded border border-theme-border">
                {flight.flightNumber}
              </span>
              <span className="text-xs font-semibold text-accent">
                {resolvedFare?.name || 'Saver'} Fare
              </span>
            </div>
            <div className="text-xs text-secondary mt-1 flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-primary">
                {flight.departureAirport} → {flight.arrivalAirport}
              </span>
              {flight.stops > 0 && flight.stopoverAirport && (
                <span>
                  · via {flight.stopoverCity ? `${flight.stopoverCity} (${flight.stopoverAirport})` : flight.stopoverAirport}
                  {flight.layoverDuration ? ` (${flight.layoverDuration} layover)` : ''}
                </span>
              )}
              <span>· {passengerCount} Traveler{passengerCount > 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>
        <div className="text-left sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-theme-border shrink-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Running Total (Fare + Taxes + Add-ons)
          </div>
          <div className="text-xl font-black text-primary">{currency(estimatedGrandTotal)}</div>
        </div>
      </div>

      <div className="space-y-6">
        {/* SEAT SELECTION */}
        <AircraftSeatMap
          flightNumber={flight.flightNumber || flight.flightId || ''}
          fareId={activeFareId}
          passengers={passengers}
          selectedSeats={selectedSeats}
          activePassengerIndex={activePassengerIndex}
          onSelectPassenger={setActivePassengerIndex}
          onToggleSeat={(seatCode, isBlocked) => {
            if (seatConflictNotice) setSeatConflictNotice('');
            handleSeatToggle(seatCode, isBlocked);
          }}
          onRemoveSeat={handleRemoveSeat}
          formatCurrency={currency}
          occupiedSeats={occupiedSeats}
          unavailableSeats={unavailableSeats}
          loadingSeats={loadingSeats}
          seatConflictNotice={seatConflictNotice}
          onRefreshSeats={refreshSeatMap}
        />

        {/* BAGGAGE */}
        <Card className="border-theme-border shadow-sm overflow-hidden" noPadding>
          <div className="bg-surface px-6 py-5 border-b border-theme-border flex items-center gap-3">
            <div className="p-2 bg-brand-50 dark:bg-brand-950/50 text-accent rounded-lg">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary">
                {t('addons.baggageTitle')}
              </h2>
              <p className="text-xs text-secondary font-medium mt-0.5">
                {t('addons.baggageSubtitle')}
              </p>
            </div>
          </div>

          <div className="p-6">
            <div className="grid sm:grid-cols-2 gap-4 mb-8">
              <div className="rounded-xl border border-theme-border bg-elevated/60 p-5">
                <div className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">
                  {t('addons.cabinBaggage')}
                </div>
                <div className="font-bold text-primary flex items-center gap-2 text-sm">
                  <Briefcase className="w-4 h-4 text-muted" />
                  {includedCabin}
                </div>
              </div>

              <div className="rounded-xl border border-theme-border bg-elevated/60 p-5">
                <div className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">
                  {t('addons.checkInBaggage')}
                </div>
                <div className="font-bold text-primary flex items-center gap-2 text-sm">
                  <Briefcase className="w-4 h-4 text-muted" />
                  {includedCheckIn}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-primary mb-3">
                {t('addons.extraBaggage')}
              </h3>
              <div className="grid sm:grid-cols-4 gap-3">
                {baggageOptions.map(([kg, title, price]) => (
                  <OptionCard
                    key={kg}
                    selected={extraBaggageKg === kg}
                    onClick={() => setExtraBaggageKg(kg)}
                    title={title}
                    price={price}
                    currency={currency}
                    includedText={t('common.included')}
                  />
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* MEALS */}
        <Card className="border-theme-border shadow-sm overflow-hidden" noPadding>
          <div className="bg-surface px-6 py-5 border-b border-theme-border flex items-center gap-3">
            <div className="p-2 bg-brand-50 dark:bg-brand-950/50 text-accent rounded-lg">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary">
                {t('addons.mealTitle')}
              </h2>
              <p className="text-xs text-secondary font-medium mt-0.5">
                {t('addons.mealSubtitle')}
              </p>
            </div>
          </div>

          <div className="p-6">
            <div className="flex overflow-x-auto no-scrollbar gap-2 mb-6 pb-2">
              {mealCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveMealTab(cat)}
                  className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-all duration-200 cursor-pointer ${
                    activeMealTab === cat
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'bg-elevated text-secondary hover:text-primary border border-theme-border'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {mealOptions
                .filter(([, , , group]) => group === activeMealTab)
                .map(([value, title]) => {
                  const unitPrice = mealPriceFor(value, activeFareId);
                  return (
                    <OptionCard
                      key={value}
                      selected={meal === value}
                      onClick={() => setMeal(value)}
                      title={title}
                      price={unitPrice}
                      detail={passengerCount > 1 && unitPrice > 0 ? `${passengerCount} × ${currency(unitPrice)}` : undefined}
                      currency={currency}
                      includedText={t('common.included')}
                    />
                  );
                })}
            </div>

            <div className="mt-8 pt-6 border-t border-theme-border">
              <h3 className="text-sm font-bold text-primary mb-3">
                {t('addons.noMealHeading')}
              </h3>
              <div className="max-w-xs">
                <OptionCard
                  selected={meal === 'NONE'}
                  onClick={() => setMeal('NONE')}
                  title={t('addons.noMealOption')}
                  price={0}
                  currency={currency}
                  includedText={t('common.included')}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* ADD-ONS SUMMARY */}
        <Card className="border-slate-800 shadow-md mt-8 !bg-slate-900 text-white">
          <div className="p-2 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="w-full sm:w-auto">
              <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-4">
                {t('addons.summaryTitle')}
              </h3>

              <div className="space-y-2 mb-4 w-full sm:min-w-[260px]">
                <div className="flex justify-between items-center text-sm font-medium gap-4">
                  <span className="text-slate-300">
                    {t('booking.review.seat')} {seatString ? `(${seatString})` : ''}
                  </span>
                  <span className="text-white">{currency(totalSeatPrice)}</span>
                </div>

                <div className="flex justify-between items-center text-sm font-medium gap-4">
                  <span className="text-slate-300">
                    {t('booking.review.extraBaggage')} {extraBaggageKg ? `(+${extraBaggageKg}kg)` : ''}
                  </span>
                  <span className="text-white">{currency(baggagePrice)}</span>
                </div>

                <div className="flex justify-between items-center text-sm font-medium gap-4">
                  <span className="text-slate-300">
                    {t('booking.review.meal')} {meal !== 'NONE' ? `(${selectedMeal[1]})` : ''}
                  </span>
                  <span className="text-white">{currency(mealPrice)}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-700 space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-semibold text-slate-300">{t('addons.totalAddons')}</span>
                  <span className="font-bold text-white">{currency(addOnsTotal)}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>Base Fare ({passengerCount}x · {resolvedFare?.name || 'Saver'})</span>
                  <span>{currency(totalBaseFare)}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>Taxes &amp; Regulatory Fees</span>
                  <span>{currency(taxesAndFees)}</span>
                </div>
                <div className="pt-2 border-t border-slate-700/70 flex justify-between items-center gap-4">
                  <span className="font-bold text-slate-100">Estimated Total Payable</span>
                  <span className="text-2xl font-black text-white">{currency(estimatedGrandTotal)}</span>
                </div>
              </div>
            </div>

            <div className="w-full sm:w-auto flex flex-col gap-3 sm:items-end">
              <Button
                type="button"
                onClick={continueToReview}
                className="w-full sm:w-auto py-3 px-8 font-bold rounded-xl shadow-lg"
              >
                {t('addons.continueReview')}
              </Button>

              <button
                type="button"
                onClick={() => navigate(-1)}
                className="text-sm font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {t('addons.backPassengers')}
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
