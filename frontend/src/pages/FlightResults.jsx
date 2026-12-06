import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { flightService } from '../services/flight.service';
import { placesService } from '../services/places.service';
import Button from '../components/ui/Button';
import { Plane, Loader2, X, ChevronRight, ChevronLeft, Check, Info, Calendar, Users } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import AirportAutocomplete from '../components/flights/AirportAutocomplete';
import AirlineLogo from '../components/flights/AirlineLogo';

const todayIso = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
};

const addDaysIso = (dateStr, days) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
};

const formatDateParts = (dateStr) => {
  if (!dateStr) return { weekday: '', dayMonth: '' };
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const dayMonth = `${dt.getUTCDate()} ${dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}`;
  return { weekday, dayMonth };
};

// In-memory module cache to persist calendar prices across booking navigation and tab returns
const globalCalendarCache = new Map();

// Subcomponent: 7-Day Fare Calendar
function FareCalendar({ criteria, windowStartDate, activeDate, activeDatePrice, activeDateSource, searchLoading, searchError, onDateSelect, onNavigateLeft, onNavigateRight, canNavigateLeft }) {
  const { formatMoney } = useSettings();
  const routeKey = criteria.from && criteria.to
    ? `${criteria.from.toUpperCase()}_${criteria.to.toUpperCase()}_${criteria.adults || 1}_${criteria.class || 'Economy'}_${criteria.source || 'auto'}`
    : '';

  const [calendarMap, setCalendarMap] = useState(() => {
    return routeKey && globalCalendarCache.has(routeKey)
      ? { ...globalCalendarCache.get(routeKey) }
      : {};
  });
  const [, setCalendarSource] = useState(null);
  const [loading, setLoading] = useState(false);
  const [calendarError, setCalendarError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  // Sync calendarMap when routeKey changes to prevent displaying stale route prices
  useEffect(() => {
    if (routeKey && globalCalendarCache.has(routeKey)) {
      setCalendarMap({ ...globalCalendarCache.get(routeKey) });
    } else {
      setCalendarMap({});
    }
  }, [routeKey]);

  // Sync activeDatePrice into calendarMap and global cache as soon as it resolves
  useEffect(() => {
    if (activeDate && activeDatePrice && activeDateSource && routeKey) {
      setCalendarMap((prev) => {
        if (prev[activeDate]?.price === activeDatePrice) return prev;
        const updated = {
          ...prev,
          [activeDate]: {
            ...(prev[activeDate] || {}),
            date: activeDate,
            price: activeDatePrice,
            status: 'available',
            isLive: activeDateSource === 'Live',
            source: activeDateSource
          }
        };
        globalCalendarCache.set(routeKey, updated);
        return updated;
      });
    }
  }, [activeDate, activeDatePrice, activeDateSource, routeKey]);

  // Compute 7 visible dates strictly from windowStartDate
  const dateList = useMemo(() => {
    if (!windowStartDate) return [];
    return Array.from({ length: 7 }, (_, i) => addDaysIso(windowStartDate, i));
  }, [windowStartDate]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const fetchCalendar = async () => {
      if (!criteria.from || !criteria.to || !windowStartDate) return;

      const cachedCalendar = routeKey ? globalCalendarCache.get(routeKey) : null;
      const hasCompleteCachedWindow = dateList.length === 7 && dateList.every((date) => cachedCalendar?.[date] !== undefined);
      if (hasCompleteCachedWindow) {
        setCalendarMap({ ...cachedCalendar });
        setCalendarSource(cachedCalendar[dateList[0]]?.source || null);
        setCalendarError(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      setCalendarError(false);
      try {
        const res = await flightService.getFareCalendar(
          {
            from: criteria.from,
            to: criteria.to,
            date: windowStartDate,
            adults: criteria.adults,
            class: criteria.class,
            source: criteria.source,
          },
          { signal: controller.signal }
        );

        if (active && res && res.data && Array.isArray(res.data.calendar)) {
          const newEntries = {};
          for (const item of res.data.calendar) {
            newEntries[item.date] = {
              price: item.price,
              isLive: item.isLive,
              source: item.source,
              status: item.status || (typeof item.price === 'number' && item.price > 0 ? 'available' : 'no_flights'),
            };
          }
          setCalendarMap((prev) => {
            const merged = { ...prev, ...newEntries };
            if (routeKey) globalCalendarCache.set(routeKey, merged);
            return merged;
          });
          setCalendarSource(res.data.source || (res.data.isLive ? 'Live' : 'Demo'));
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('[FareCalendar] Error fetching calendar:', err);
        if (active) {
          setCalendarError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchCalendar();
    return () => {
      active = false;
      controller.abort();
    };
  }, [criteria.from, criteria.to, windowStartDate, criteria.adults, criteria.class, criteria.source, retryKey, dateList, routeKey]);

  if (dateList.length === 0) return null;

  return (
    <div className="bg-surface border-b border-theme-border py-2.5 shadow-sm transition-colors">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1.5 sm:gap-2">
        {/* Left Arrow Button */}
        <button
          type="button"
          disabled={!canNavigateLeft}
          onClick={onNavigateLeft}
          aria-label="Previous day"
          title={canNavigateLeft ? 'Previous day' : 'Cannot navigate to past dates'}
          className="p-1.5 sm:p-2 rounded-xl border border-theme-border bg-page hover:bg-elevated hover:border-brand-400 disabled:opacity-25 disabled:cursor-not-allowed transition-all shrink-0 text-primary shadow-xs"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* 7-Date Strip */}
        <div className="flex-1 flex md:grid md:grid-cols-7 gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5 snap-x">
          {dateList.map((dateStr) => {
            const isSelected = dateStr === activeDate;
            const isPast = dateStr < todayIso();
            const { weekday, dayMonth } = formatDateParts(dateStr);

            const entry = calendarMap[dateStr];

            // Selected date uses authoritative lowest price from current results if available (unless search errored)
            const isSelectedDateError = isSelected && Boolean(searchError);
            const isSelectedDatePending = isSelected && !searchError && (
              searchLoading || (loading && entry === undefined && activeDatePrice == null)
            );
            const price = isSelectedDatePending
              ? null
              : isSelected
                ? (isSelectedDateError ? null : (activeDatePrice !== undefined && activeDatePrice !== null ? activeDatePrice : entry?.price))
                : entry?.price;

            const isPending = isSelectedDatePending || (loading && !isSelected && entry === undefined);
            const isError = entry?.status === 'error' || isSelectedDateError || (calendarError && entry === undefined);

            return (
              <button
                key={dateStr}
                type="button"
                disabled={isPast}
                onClick={() => onDateSelect(dateStr)}
                className={`py-2 px-2 rounded-xl border flex flex-col items-center justify-center transition-all min-w-[84px] sm:min-w-[96px] md:min-w-0 shrink-0 snap-start select-none ${
                  isSelected
                    ? 'bg-brand-50 border-brand-500 shadow-md ring-2 ring-brand-500/25 dark:bg-brand-950/40 dark:border-brand-400'
                    : isPast
                      ? 'border-transparent opacity-30 cursor-not-allowed bg-transparent'
                      : price === null
                        ? 'border-theme-border/70 hover:border-brand-300 hover:bg-elevated bg-page'
                        : 'border-theme-border hover:border-brand-400 hover:bg-elevated hover:shadow-xs bg-page'
                }`}
              >
                {/* Date & Weekday */}
                <div className={`text-[10px] sm:text-xs font-black uppercase tracking-wider mb-0.5 sm:mb-1 ${
                  isSelected ? 'text-brand-700 dark:text-brand-300' : 'text-secondary'
                }`}>
                  <span>{weekday}</span>, <span>{dayMonth}</span>
                </div>

                {/* Price / Status */}
                <div className={`text-xs sm:text-sm font-black flex items-center justify-center gap-1 h-5 sm:h-6 min-w-0 transition-opacity duration-300 ${
                  isSelected
                    ? 'text-brand-700 dark:text-brand-300'
                    : typeof price === 'number' && price > 0
                      ? 'text-primary'
                      : 'text-muted'
                }`}>
                  {isPending ? (
                    <span className="inline-block w-10 sm:w-14 h-3.5 sm:h-4 bg-slate-200/80 dark:bg-slate-700/80 rounded animate-pulse" />
                  ) : isError ? (
                    <span className="text-[10px] sm:text-[11px] font-bold text-amber-600 dark:text-amber-400">Unavailable</span>
                  ) : typeof price === 'number' && price > 0 ? (
                    <div className="flex items-center gap-1 animate-fade-in">
                      <span>{formatMoney(price, 'INR')}</span>
                    </div>
                  ) : (
                    <span className="text-[10px] sm:text-[11px] font-semibold text-muted">No flights</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Arrow Button */}
        <button
          type="button"
          onClick={onNavigateRight}
          aria-label="Next day"
          title="Next day"
          className="p-1.5 sm:p-2 rounded-xl border border-theme-border bg-page hover:bg-elevated hover:border-brand-400 transition-all shrink-0 text-primary shadow-xs"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {calendarError && (
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            className="text-[11px] font-bold text-brand-600 hover:text-brand-700 underline shrink-0 px-2"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}

// Subcomponent: View Fares Modal
function ViewFaresModal({ flight, onClose, onBook }) {
  const { t, formatMoney } = useSettings();
  
  // Stagger animation state
  const [visible, setVisible] = useState(false);
  useEffect(() => { setVisible(true); }, []);

  const rawFareOptions = flight.fareOptions || [
    { id: 'standard', name: 'Standard', price: flight.price, cabinBaggage: flight.cabinBaggageKg ? `${flight.cabinBaggageKg}kg` : '7kg', checkInBaggage: flight.checkInBaggageKg ? `${flight.checkInBaggageKg}kg` : '15kg', cancellationFee: 'Check rules', dateChangeFee: 'Check rules' }
  ];

  // Strictly maximum THREE genuine fare choices per product requirement
  const fareOptions = rawFareOptions.slice(0, 3);

  const modalWidthClass = fareOptions.length === 1 ? 'max-w-md' : fareOptions.length === 2 ? 'max-w-2xl' : 'max-w-4xl';
  const gridClass = fareOptions.length === 1 ? 'grid-cols-1 max-w-sm mx-auto' : fareOptions.length === 2 ? 'grid-cols-1 md:grid-cols-2 max-w-xl mx-auto' : 'grid-cols-1 md:grid-cols-3';

  return (
    <div className={`fixed inset-0 z-[999] bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 transition-all duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      <div className={`w-full ${modalWidthClass} bg-surface/95 backdrop-blur-xl border border-white/20 dark:border-white/10 rounded-t-2xl sm:rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] overflow-hidden flex flex-col max-h-[90vh] transition-all duration-300 transform ${visible ? 'translate-y-0 scale-100' : 'translate-y-12 sm:translate-y-8 scale-95'}`}>
        
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-theme-border flex justify-between items-center bg-surface/80">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-primary">{t('flights.selectFare')}</h2>
              {flight.source === 'Live' && (
                <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Live GDS
                </span>
              )}
            </div>
            <div className="text-sm font-semibold text-secondary mt-1 flex items-center gap-2">
              <AirlineLogo logoUrl={flight.airlineLogoUrl} airlineCode={flight.airlineCode} airlineName={flight.airline} className="w-5 h-5" />
              <span>{flight.airline} · {flight.flightNumber}</span>
              <span className="text-muted">•</span>
              <span>{flight.departureAirport} → {flight.arrivalAirport}</span>
              <span className="text-muted">•</span>
              <span>{new Date(flight.departureTime).toLocaleDateString()}</span>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close fare options" className="p-2 hover:bg-elevated rounded-full transition-colors text-secondary cursor-pointer"><X className="w-6 h-6" /></button>
        </div>

        {/* Fare Options */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-surface">
          <div className={`grid gap-4 ${gridClass}`}>
            {fareOptions.map((fare) => (
              <div key={fare.id} className="border border-theme-border hover:border-brand-500 hover:shadow-lg rounded-xl flex flex-col transition-all cursor-pointer group bg-page" onClick={() => onBook(flight, fare)}>
                <div className="p-5 border-b border-theme-border bg-elevated rounded-t-xl">
                  <div className="text-lg font-black text-primary mb-1 uppercase tracking-wider">{fare.name}</div>
                  <div className="text-2xl font-black text-brand-600 dark:text-brand-400">{formatMoney(fare.price, flight.currency)}</div>
                </div>
                
                <div className="p-5 flex-1 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5"><Check className="w-4 h-4 text-green-500" /></div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-widest text-muted">Cabin Baggage</div>
                      <div className="text-sm font-semibold text-primary">{fare.cabinBaggage}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5"><Check className="w-4 h-4 text-green-500" /></div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-widest text-muted">Check-in Baggage</div>
                      <div className="text-sm font-semibold text-primary">{fare.checkInBaggage}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5"><Check className="w-4 h-4 text-green-500" /></div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-widest text-muted">Cancellation</div>
                      <div className="text-sm font-semibold text-primary">{fare.cancellationFee}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5"><Check className="w-4 h-4 text-green-500" /></div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-widest text-muted">Date Change</div>
                      <div className="text-sm font-semibold text-primary">{fare.dateChangeFee}</div>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <Button
                    className="w-full font-black uppercase tracking-widest text-xs py-3"
                    onClick={(e) => { e.stopPropagation(); onBook(flight, fare); }}
                  >
                    Book {fare.name}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

export default function FlightResults() {
  const { t, formatMoney } = useSettings();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  // ── URL params (authoritative source of truth for current search) ───────────
  const urlFrom     = searchParams.get('from')   || '';
  const urlTo       = searchParams.get('to')     || '';
  const urlDate     = searchParams.get('date')   || todayIso();
  const urlReturnDate = searchParams.get('returnDate') || '';
  const urlAdults   = searchParams.get('adults') || '1';
  const urlChildren = searchParams.get('children') || '0';
  const urlInfants  = searchParams.get('infants') || '0';
  const urlChildAges = searchParams.get('childAges') || '';
  const urlClass    = searchParams.get('class')  || 'Economy';
  const urlFare     = searchParams.get('fare')   || 'Regular';
  const urlSource   = searchParams.get('source') || '';

  // ── Search-bar input state (separate from URL params) ────────────────────────
  const [displayFrom, setDisplayFrom] = useState(urlFrom);
  const [displayTo,   setDisplayTo]   = useState(urlTo);
  const [fromAirport, setFromAirport] = useState(null);
  const [toAirport,   setToAirport]   = useState(null);
  const [searchDate,  setSearchDate]  = useState(urlDate);
  const [returnDate, setReturnDate] = useState(urlReturnDate);
  const [validationMsg, setValidationMsg] = useState('');

  // Stable 7-day fare calendar window start date
  const [windowStartDate, setWindowStartDate] = useState(urlDate);

  // Sync windowStartDate only when urlDate moves outside the current 7-day window
  useEffect(() => {
    if (!urlDate) return;
    const winEnd = addDaysIso(windowStartDate, 6);
    if (urlDate < windowStartDate || urlDate > winEnd) {
      setWindowStartDate(urlDate);
    }
  }, [urlDate]);

  const handleNavigateLeft = () => {
    if (windowStartDate <= todayIso()) return;
    setWindowStartDate((prev) => addDaysIso(prev, -1));
  };

  const handleNavigateRight = () => {
    setWindowStartDate((prev) => addDaysIso(prev, 1));
  };

  // When URL changes (new search landed), sync the search bar displays
  useEffect(() => {
    setDisplayFrom(urlFrom);
    setDisplayTo(urlTo);
    setSearchDate(urlDate);
    setReturnDate(urlReturnDate);

    if (urlFrom) {
      const match = placesService.matchLocalAirports(urlFrom)[0];
      if (match) {
        setFromAirport({
          code: match.iataCode || match.code || urlFrom,
          name: match.displayName || match.name,
          city: match.city,
          country: match.country,
        });
      } else {
        setFromAirport({ code: urlFrom, name: urlFrom, city: urlFrom, country: '' });
      }
    } else {
      setFromAirport(null);
    }

    if (urlTo) {
      const match = placesService.matchLocalAirports(urlTo)[0];
      if (match) {
        setToAirport({
          code: match.iataCode || match.code || urlTo,
          name: match.displayName || match.name,
          city: match.city,
          country: match.country,
        });
      } else {
        setToAirport({ code: urlTo, name: urlTo, city: urlTo, country: '' });
      }
    } else {
      setToAirport(null);
    }

    setValidationMsg('');
  }, [urlFrom, urlTo, urlDate, urlReturnDate]);

  // ── Flight results state ─────────────────────────────────────────────────────
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchError, setSearchError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [nonStopOnly, setNonStopOnly] = useState(false);
  const [morningOnly, setMorningOnly] = useState(false);
  const [refundableOnly, setRefundableOnly] = useState(false);
  const [selectedAirlines, setSelectedAirlines] = useState([]);
  const [sortByOption, setSortByOption] = useState('cheapest');

  const [selectedFlightForFares, setSelectedFlightForFares] = useState(null);

  const toggleAirlineFilter = (code) => {
    setSelectedAirlines((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    );
  };

  const clearAllFilters = () => {
    setNonStopOnly(false);
    setMorningOnly(false);
    setRefundableOnly(false);
    setSelectedAirlines([]);
  };

  const airlineFacets = useMemo(() => {
    const map = new Map();
    for (const f of flights) {
      const code = String(f.airlineCode || f.airline || '').trim().toUpperCase();
      if (!code) continue;
      const existing = map.get(code);
      const price = Number(f.price || 0);
      if (!existing) {
        map.set(code, {
          code,
          name: f.airline || code,
          logoUrl: f.airlineLogoUrl || null,
          count: 1,
          minPrice: price,
        });
      } else {
        existing.count += 1;
        if (price > 0 && (existing.minPrice <= 0 || price < existing.minPrice)) {
          existing.minPrice = price;
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.minPrice - b.minPrice);
  }, [flights]);

  const parseDurationMinutes = (durationStr) => {
    if (!durationStr) return 0;
    const hMatch = String(durationStr).match(/(\d+)\s*h/i);
    const mMatch = String(durationStr).match(/(\d+)\s*m/i);
    return (hMatch ? parseInt(hMatch[1], 10) * 60 : 0) + (mMatch ? parseInt(mMatch[1], 10) : 0);
  };

  const getDepartureHour = (isoString) => {
    const m = String(isoString || '').match(/T(\d{2}):/);
    if (m) return parseInt(m[1], 10);
    const d = new Date(isoString);
    return Number.isNaN(d.getTime()) ? 12 : d.getHours();
  };

  const displayedFlights = useMemo(() => {
    const filtered = flights.filter((f) => {
      if (selectedAirlines.length > 0) {
        const code = String(f.airlineCode || f.airline || '').trim().toUpperCase();
        if (!selectedAirlines.includes(code)) return false;
      }
      if (nonStopOnly && Number(f.stops) !== 0) return false;
      if (morningOnly) {
        const hr = getDepartureHour(f.departureTime);
        if (hr < 5 || hr >= 12) return false;
      }
      if (refundableOnly) {
        const hasRefundableOption = f.isRefundable === true || (Array.isArray(f.fareOptions) && f.fareOptions.some((opt) => /free|₹\d/i.test(opt.cancellationFee || '') && !/non-refundable/i.test(opt.cancellationFee || '')));
        if (!hasRefundableOption) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    if (sortByOption === 'fastest') {
      sorted.sort((a, b) => parseDurationMinutes(a.duration) - parseDurationMinutes(b.duration));
    } else if (sortByOption === 'departure') {
      sorted.sort((a, b) => new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime());
    } else {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    return sorted;
  }, [flights, selectedAirlines, nonStopOnly, morningOnly, refundableOnly, sortByOption]);

  const lowestPriceForActiveDate = useMemo(() => {
    if (!flights || flights.length === 0) return null;
    const validPrices = flights.map((f) => f.price).filter((p) => typeof p === 'number' && p > 0);
    return validPrices.length > 0 ? Math.min(...validPrices) : null;
  }, [flights]);
  const activeDateSource = flights.length > 0 && flights.every((flight) => flight.source === 'Live')
    ? 'Live'
    : flights.length > 0
      ? 'Demo'
      : null;

  const searchSeqRef = useRef(0);

  useEffect(() => {
    if (!urlFrom || !urlTo) {
      setFlights([]);
      setLoading(false);
      return;
    }

    const seq = ++searchSeqRef.current;
    const controller = new AbortController();
    const startTime = performance.now();

    setLoading(true);
    setSearchError('');
    setSelectedAirlines([]);
    setFlights([]); // Clear old results immediately so previous date flights do not persist while loading

    flightService.searchFlights({
      from: urlFrom,
      to: urlTo,
      date: urlDate,
      returnDate: urlReturnDate,
      adults: Number(urlAdults) || 1,
      children: Number(urlChildren) || 0,
      infants: Number(urlInfants) || 0,
      childAges: urlChildAges,
      class: urlClass,
      sortBy: 'price',
      sortOrder: 'asc',
      source: urlSource || undefined,
    }, { signal: controller.signal })
      .then((data) => {
        if (seq !== searchSeqRef.current) return;
        console.log(`[FlightResults] Search for ${urlFrom}->${urlTo} on ${urlDate} returned in ${(performance.now() - startTime).toFixed(0)}ms`);
        const offers = data.data.flights || [];
        const fetched = Array.from(new Map(offers.map((flight) => [flight.id, flight])).values());
        setFlights(fetched);
      })
      .catch((err) => {
        if (controller.signal.aborted || seq !== searchSeqRef.current) return;
        console.error('[FlightResults] Search error:', err);
        setFlights([]);
        const errorMsg = err.response?.data?.message || err.message || 'We could not load flights right now. Please try again.';
        setSearchError(errorMsg);
      })
      .finally(() => {
        if (seq === searchSeqRef.current) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [urlFrom, urlTo, urlDate, urlReturnDate, urlAdults, urlChildren, urlInfants, urlClass, urlFare, urlSource, retryCount]);

  const handleFromTextChange = (text) => {
    setDisplayFrom(text);
    setFromAirport(null);
    setValidationMsg('');
  };

  const handleToTextChange = (text) => {
    setDisplayTo(text);
    setToAirport(null);
    setValidationMsg('');
  };

  const handleFromSelect = (airport) => {
    if (toAirport && toAirport.code === airport.code) {
      setValidationMsg('Origin and destination cannot be the same airport.');
      return;
    }
    setFromAirport(airport);
    setDisplayFrom(airport.city || airport.code || airport.name);
    setValidationMsg('');
  };

  const handleToSelect = (airport) => {
    if (fromAirport && fromAirport.code === airport.code) {
      setValidationMsg('Destination and origin cannot be the same airport.');
      return;
    }
    setToAirport(airport);
    setDisplayTo(airport.city || airport.code || airport.name);
    setValidationMsg('');
  };

  const executeSearch = (overrideDate = null, overrideSource = undefined) => {
    let effectiveFrom = fromAirport ? fromAirport.code : (displayFrom.trim().length === 3 ? displayFrom.trim().toUpperCase() : null);
    let effectiveTo = toAirport ? toAirport.code : (displayTo.trim().length === 3 ? displayTo.trim().toUpperCase() : null);
    
    if (!effectiveFrom && displayFrom.trim()) {
      const match = placesService.matchLocalAirports(displayFrom.trim())[0];
      if (match) effectiveFrom = match.iataCode || match.code;
    }
    if (!effectiveTo && displayTo.trim()) {
      const match = placesService.matchLocalAirports(displayTo.trim())[0];
      if (match) effectiveTo = match.iataCode || match.code;
    }

    if (!effectiveFrom || !effectiveTo || effectiveFrom === effectiveTo) {
      setValidationMsg('Please select valid and distinct departure/destination airports.');
      return;
    }
    
    setValidationMsg('');
    
    const targetDate = overrideDate || searchDate;
    let qs = `/flights?from=${encodeURIComponent(effectiveFrom)}&to=${encodeURIComponent(effectiveTo)}&date=${encodeURIComponent(targetDate)}`;
    if (returnDate && returnDate > targetDate) qs += `&returnDate=${encodeURIComponent(returnDate)}`;
    
    // Preserve other context
    qs += `&adults=${encodeURIComponent(urlAdults)}&children=${encodeURIComponent(urlChildren)}&infants=${encodeURIComponent(urlInfants)}`;
    if (urlChildAges) qs += `&childAges=${encodeURIComponent(urlChildAges)}`;
    qs += `&class=${encodeURIComponent(urlClass)}&fare=${encodeURIComponent(urlFare)}`;
    const effectiveSource = overrideSource !== undefined ? overrideSource : urlSource;
    if (effectiveSource) qs += `&source=${encodeURIComponent(effectiveSource)}`;
    
    navigate(qs);
  };

  const handleBook = (flight, selectedFare) => {
    setSelectedFlightForFares(null);

    const fareId = selectedFare?.id || 'saver';
    const fareName = selectedFare?.name || (fareId === 'flex' ? 'Flex' : fareId === 'standard' ? 'Standard' : 'Saver');
    const farePrice = selectedFare?.price ?? flight.price;
    const adults = Math.max(1, parseInt(urlAdults, 10) || 1);
    const children = Math.max(0, parseInt(urlChildren, 10) || 0);
    const infants = Math.max(0, parseInt(urlInfants, 10) || 0);

    const bookingDraft = {
      flightId: flight.id,
      flight,
      selectedFare: {
        id: fareId,
        name: fareName,
        price: farePrice,
        cabinBaggage: selectedFare?.cabinBaggage,
        checkInBaggage: selectedFare?.checkInBaggage,
        cancellationFee: selectedFare?.cancellationFee,
        dateChangeFee: selectedFare?.dateChangeFee,
      },
      searchContext: {
        from: flight.departureAirport,
        to: flight.arrivalAirport,
        date: searchDate,
        adults,
        children,
        infants,
        totalPassengers: adults + children + infants,
        cabinClass: urlClass,
      },
    };

    const draftJson = JSON.stringify(bookingDraft);

    // 1. Maintain draft in current tab's sessionStorage
    try {
      sessionStorage.setItem(`smarttrip_flight_draft_${flight.id}`, draftJson);
    } catch (draftError) {
      console.warn('[FlightResults] Could not store draft in sessionStorage:', draftError);
    }

    // 2. Cross-tab handoff via localStorage (scoped specifically to this flight ID)
    try {
      localStorage.setItem(`smarttrip_flight_handoff_${flight.id}`, draftJson);
    } catch (handoffError) {
      console.warn('[FlightResults] Could not store handoff in localStorage:', handoffError);
    }

    const query = new URLSearchParams({
      fare: fareId,
      adults: String(adults),
      children: String(children),
      infants: String(infants),
      date: searchDate,
    });

    const targetUrl = `/flights/${encodeURIComponent(flight.id)}/passenger?${query.toString()}`;

    // 3. Open Passenger Details in a new browser tab
    let newTab = null;
    try {
      newTab = window.open(targetUrl, '_blank');
      setSelectedFlightForFares(null);
    } catch (err) {
      console.warn('[FlightResults] window.open failed:', err);
    }

    // 4. Graceful fallback if popup blocker prevented opening new tab
    if (!newTab || newTab.closed || typeof newTab.closed === 'undefined') {
      navigate(targetUrl, { state: bookingDraft });
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    const m = String(isoString).match(/T(\d{2}):(\d{2})/);
    if (m) {
      let h = parseInt(m[1], 10);
      const min = m[2];
      const ampm = h >= 12 ? 'pm' : 'am';
      h = h % 12 || 12;
      return `${h}:${min} ${ampm}`;
    }
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="bg-page pb-16">

      {/* ── 1. Search Summary & Fare Calendar (Coordinated Sticky) ──────────────────────── */}
      <div className="sticky top-[64px] z-40 flex flex-col shadow-sm">
        <div className="bg-surface border-b border-theme-border text-primary transition-colors">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-start md:items-center gap-3">
            <div className="flex items-start gap-2 bg-page border border-transparent focus-within:border-brand-500 transition-colors p-1.5 rounded-lg w-full md:w-auto flex-1 min-w-0">
              <AirportAutocomplete
                id="resultsFrom"
                value={displayFrom}
                airport={fromAirport}
                onChange={handleFromTextChange}
                onSelect={handleFromSelect}
                placeholder="From"
                className="w-full text-sm font-black"
                disabledCode={toAirport?.code}
                disabledReason="destination"
              />
            </div>
            <span className="text-muted hidden md:block shrink-0"><ChevronRight className="w-4 h-4"/></span>
            <div className="flex items-start gap-2 bg-page border border-transparent focus-within:border-brand-500 transition-colors p-1.5 rounded-lg w-full md:w-auto flex-1 min-w-0">
              <AirportAutocomplete
                id="resultsTo"
                value={displayTo}
                airport={toAirport}
                onChange={handleToTextChange}
                onSelect={handleToSelect}
                placeholder="To"
                className="w-full text-sm font-black"
                disabledCode={fromAirport?.code}
                disabledReason="origin"
              />
            </div>
            <div className="flex items-center gap-2 bg-page border border-theme-border p-1.5 rounded-lg w-full md:w-auto flex-1">
              <Calendar className="w-4 h-4 text-brand-600 shrink-0 ml-1" />
              <input
                type="date"
                aria-label="Departure date"
                value={searchDate}
                min={todayIso()}
                onChange={(e) => setSearchDate(e.target.value)}
                className="bg-transparent border-none font-bold text-sm p-1 outline-none w-full text-primary cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-2 bg-page border border-theme-border p-2 rounded-lg w-full md:w-auto min-w-[170px] flex-[0.9]">
              <Users className="w-4 h-4 text-brand-600 shrink-0" />
              <div className="font-bold text-xs uppercase tracking-wider text-primary truncate flex items-center gap-1.5">
                <span>{parseInt(urlAdults, 10) + parseInt(urlChildren, 10) + parseInt(urlInfants, 10)} Traveller{parseInt(urlAdults, 10) + parseInt(urlChildren, 10) + parseInt(urlInfants, 10) !== 1 ? 's' : ''}</span>
                <span className="text-muted">·</span>
                <span className="text-brand-600 bg-brand-50 dark:bg-brand-950/60 px-1.5 py-0.5 rounded text-[11px] font-black">{urlClass}</span>
              </div>
            </div>
            <button onClick={() => executeSearch()} className="bg-brand-600 hover:bg-brand-700 text-white font-black text-xs uppercase tracking-widest px-6 py-3 rounded-lg transition-colors w-full md:w-auto shrink-0 shadow-sm cursor-pointer">
              Search
            </button>
          </div>
          {validationMsg && <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-2"><p className="text-red-500 text-xs font-bold">{validationMsg}</p></div>}
        </div>
        
        {/* 7-Day Fare Calendar included in the sticky block */}
        <FareCalendar
          criteria={{ from: urlFrom, to: urlTo, adults: urlAdults, class: urlClass, source: urlSource || undefined }}
          windowStartDate={windowStartDate}
          activeDate={urlDate}
          activeDatePrice={lowestPriceForActiveDate}
          activeDateSource={activeDateSource}
          searchLoading={loading}
          searchError={searchError}
          onDateSelect={(d) => executeSearch(d)}
          onNavigateLeft={handleNavigateLeft}
          onNavigateRight={handleNavigateRight}
          canNavigateLeft={windowStartDate > todayIso()}
        />
      </div>

      {/* ── 3. Filters + Sort + Results ────────────────────────────────────────────── */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 mt-6 pb-24">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* Filters */}
          <div className="hidden lg:block w-64 flex-shrink-0 space-y-4">
            <div className="bg-surface rounded-xl shadow-sm border border-theme-border overflow-hidden">
              <div className="p-4 border-b border-theme-border bg-elevated flex items-center justify-between">
                <h3 className="font-black text-primary uppercase tracking-widest text-xs">Popular Filters</h3>
                {(nonStopOnly || morningOnly || refundableOnly || selectedAirlines.length > 0) && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-[11px] font-bold text-accent hover:underline cursor-pointer"
                  >
                    Reset all
                  </button>
                )}
              </div>
              <div className="p-4 space-y-3.5">
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input type="checkbox" aria-label="Non Stop flights filter" checked={nonStopOnly} onChange={(e) => setNonStopOnly(e.target.checked)} className="w-4 h-4 accent-brand-600 rounded border-theme-border focus:ring-brand-500" />
                  <span className="text-sm font-semibold text-secondary group-hover:text-primary transition-colors">Non Stop</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input type="checkbox" aria-label="Morning Departures filter" checked={morningOnly} onChange={(e) => setMorningOnly(e.target.checked)} className="w-4 h-4 accent-brand-600 rounded border-theme-border focus:ring-brand-500" />
                  <span className="text-sm font-semibold text-secondary group-hover:text-primary transition-colors">Morning (5am–12pm)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input type="checkbox" aria-label="Refundable Fares filter" checked={refundableOnly} onChange={(e) => setRefundableOnly(e.target.checked)} className="w-4 h-4 accent-brand-600 rounded border-theme-border focus:ring-brand-500" />
                  <span className="text-sm font-semibold text-secondary group-hover:text-primary transition-colors">Refundable Fares</span>
                </label>
              </div>

              {airlineFacets.length > 0 && (
                <div className="border-t border-theme-border">
                  <div className="px-4 py-3 bg-elevated/60 border-b border-theme-border">
                    <h4 className="font-black text-primary uppercase tracking-widest text-xs">Airlines</h4>
                  </div>
                  <div className="p-4 space-y-3">
                    {airlineFacets.map((carrier) => {
                      const checked = selectedAirlines.includes(carrier.code);
                      return (
                        <label key={carrier.code} className="flex items-center justify-between gap-2 cursor-pointer group">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              aria-label={`Filter by ${carrier.name}`}
                              checked={checked}
                              onChange={() => toggleAirlineFilter(carrier.code)}
                              className="w-4 h-4 accent-brand-600 rounded border-theme-border focus:ring-brand-500 shrink-0"
                            />
                            <AirlineLogo logoUrl={carrier.logoUrl} airlineCode={carrier.code} airlineName={carrier.name} className="w-5 h-5 rounded-md p-0.5" />
                            <span className="text-xs font-semibold text-secondary group-hover:text-primary truncate transition-colors">
                              {carrier.name} <span className="text-muted">({carrier.count})</span>
                            </span>
                          </div>
                          {carrier.minPrice > 0 && (
                            <span className="text-[11px] font-bold text-primary shrink-0">
                              {formatMoney(carrier.minPrice, 'INR')}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Results */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
              <div>
                <h2 className="text-xl font-black text-primary">
                  {urlFrom && urlTo ? t('flights.routeHeading', { from: urlFrom, to: urlTo }) : t('flights.searchHeading')}
                </h2>
                {!loading && flights.length > 0 && (
                  <p className="text-xs text-muted font-medium mt-0.5">
                    Showing {displayedFlights.length} of {flights.length} available flights across {airlineFacets.length} airline{airlineFacets.length === 1 ? '' : 's'}
                  </p>
                )}
              </div>
              <select aria-label="Sort flights by" value={sortByOption} onChange={(e) => setSortByOption(e.target.value)} className="text-xs font-bold uppercase tracking-widest bg-surface border border-theme-border rounded-lg px-3 py-2 cursor-pointer text-primary focus:ring-1 focus:ring-brand-500 outline-none">
                <option value="cheapest">{t('flights.sortCheapest')}</option>
                <option value="fastest">{t('flights.sortFastest')}</option>
                <option value="departure">{t('flights.sortDeparture')}</option>
              </select>
            </div>

            {/* Responsive Compact Filter Bar for Tablet & Mobile */}
            {!loading && flights.length > 0 && (
              <div className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-3">
                <button
                  type="button"
                  onClick={() => setNonStopOnly((v) => !v)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${nonStopOnly ? 'bg-brand-600 text-white border-brand-600' : 'bg-surface text-secondary border-theme-border'}`}
                >
                  Non Stop
                </button>
                <button
                  type="button"
                  onClick={() => setMorningOnly((v) => !v)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${morningOnly ? 'bg-brand-600 text-white border-brand-600' : 'bg-surface text-secondary border-theme-border'}`}
                >
                  Morning
                </button>
                {airlineFacets.map((carrier) => {
                  const active = selectedAirlines.includes(carrier.code);
                  return (
                    <button
                      key={`mob_${carrier.code}`}
                      type="button"
                      onClick={() => toggleAirlineFilter(carrier.code)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${active ? 'bg-brand-600 text-white border-brand-600' : 'bg-surface text-secondary border-theme-border'}`}
                    >
                      <span>{carrier.name}</span>
                    </button>
                  );
                })}
                {(nonStopOnly || morningOnly || refundableOnly || selectedAirlines.length > 0) && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="shrink-0 px-3 py-1.5 rounded-full text-xs font-bold text-accent underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}

            {loading ? (
              <div className="flex flex-col items-center justify-center gap-4 py-20 px-5 bg-surface rounded-2xl shadow-sm border border-theme-border">
                <div className="flex items-center gap-3 text-brand-500"><Plane className="w-8 h-8 motion-safe:animate-bounce" /></div>
                <div className="text-center">
                  <p className="font-black text-lg text-primary">{t('flights.searchingTitle')}</p>
                  <p className="text-sm font-semibold text-secondary mt-1">{t('flights.searchingSub')}</p>
                </div>
                <div className="w-full max-w-xs h-1.5 overflow-hidden rounded-full bg-elevated mt-2"><div className="h-full w-1/2 rounded-full bg-brand-500 motion-safe:animate-pulse" /></div>
              </div>
            ) : searchError ? (
              <div className="bg-surface rounded-2xl border border-red-200 dark:border-red-900/50 py-16 px-6 text-center shadow-sm">
                <Plane className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-xl font-black text-primary mb-2">{t('flights.unavailableTitle')}</h3>
                <p className="text-secondary font-semibold mb-6 max-w-lg mx-auto">{searchError}</p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button onClick={() => setRetryCount((count) => count + 1)} className="font-black uppercase tracking-widest text-xs px-8 py-3 rounded-full">
                    {t('flights.retrySearch')}
                  </Button>
                  <Button onClick={() => executeSearch(addDaysIso(urlDate || todayIso(), 1))} variant="outline" className="font-black uppercase tracking-widest text-xs px-8 py-3 rounded-full">
                    Search Tomorrow ({formatDateParts(addDaysIso(urlDate || todayIso(), 1)).dayMonth})
                  </Button>
                  {urlSource !== 'demo' && (
                    <Button onClick={() => executeSearch(urlDate, 'demo')} variant="outline" className="font-black uppercase tracking-widest text-xs px-8 py-3 rounded-full">
                      View Sample Schedules
                    </Button>
                  )}
                </div>
              </div>
            ) : flights && flights.length > 0 && displayedFlights.length === 0 ? (
              <div className="bg-surface rounded-2xl border border-theme-border py-16 px-6 text-center shadow-sm">
                <Plane className="w-10 h-10 text-muted mx-auto mb-3" />
                <h3 className="text-lg font-black text-primary mb-2">No flights match your active filters</h3>
                <p className="text-secondary text-sm mb-5">{flights.length} flight{flights.length === 1 ? '' : 's'} available on this date before filtering.</p>
                <Button onClick={clearAllFilters} variant="outline" className="font-black uppercase tracking-widest text-xs px-6 py-2.5 rounded-full">
                  Clear Filters
                </Button>
              </div>
            ) : displayedFlights && displayedFlights.length > 0 ? (
              <div className="space-y-4">
                {displayedFlights.length > 0 && displayedFlights.every(f => f.source !== 'Live') && (
                  <div className="px-4 py-2.5 bg-surface border border-theme-border rounded-xl flex items-center gap-2.5 text-xs text-secondary">
                    <Info className="w-4 h-4 shrink-0 text-accent" />
                    <span>
                      Illustrative flight schedules and fares are shown for route planning. Live airline ticketing is not active on this environment.
                    </span>
                  </div>
                )}
                {displayedFlights.map((flight, index) => (
                  <div key={flight.id} className="min-w-0 bg-surface rounded-2xl shadow-sm border border-theme-border hover:border-brand-500/50 hover:shadow-lg transition-all duration-300 flex flex-col md:flex-row p-5 relative group animate-fade-in" style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}>
                    
                    {/* Airline Identity */}
                    <div className="w-full md:w-[220px] flex items-center gap-4 shrink-0 mb-5 md:mb-0">
                      <AirlineLogo logoUrl={flight.airlineLogoUrl} airlineCode={flight.airlineCode} airlineName={flight.airline} className="w-12 h-12 text-lg" />
                      <div className="min-w-0">
                        <div className="font-black text-primary text-base leading-tight flex items-center gap-2">
                          <span className="truncate">{flight.airline || flight.airlineCode}</span>
                          {flight.source === 'Live' && (
                            <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded flex items-center gap-1 shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                              Live GDS
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold uppercase tracking-widest text-secondary mt-0.5 flex items-center gap-1.5">
                          <span>{flight.flightNumber}</span>
                          {flight.stopoverAirport && (
                            <span className="text-[10px] font-semibold normal-case tracking-normal text-muted">
                              · via {flight.stopoverAirport}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Timeline */}
                    <div className="flex-1 min-w-0 grid grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)] items-center px-2 md:px-8 py-4 md:py-0">
                      <div className="min-w-0 text-right pr-4">
                        <div className="text-2xl font-black text-primary tracking-tight">{formatTime(flight.departureTime)}</div>
                        <div className="text-xs font-bold text-secondary uppercase mt-1">{flight.departureAirport}</div>
                        {flight.departureCity && <div className="text-[10px] font-semibold text-muted truncate mt-0.5">{flight.departureCity}</div>}
                      </div>
                      <div className="w-full flex flex-col items-center">
                        <div className="text-[10px] font-black uppercase tracking-widest text-secondary mb-1.5">{flight.duration || '--'}</div>
                        <div className="w-full relative flex items-center justify-center">
                          <div className="w-full h-[2px] bg-theme-border rounded-full"></div>
                          <div className="absolute w-2.5 h-2.5 rounded-full border-[2px] border-surface bg-muted left-0"></div>
                          <div className="absolute w-2.5 h-2.5 rounded-full border-[2px] border-surface bg-muted right-0"></div>
                          <div className={`absolute bg-surface px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${flight.stops === 0 ? 'text-green-600 border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-900/20' : 'text-secondary border-theme-border'}`}>
                            {flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop${flight.stops === 1 ? '' : 's'}`}
                          </div>
                        </div>
                      </div>
                      <div className="min-w-0 text-left pl-4">
                        <div className="text-2xl font-black text-primary tracking-tight">{formatTime(flight.arrivalTime)}</div>
                        <div className="text-xs font-bold text-secondary uppercase mt-1">{flight.arrivalAirport}</div>
                        {flight.arrivalCity && <div className="text-[10px] font-semibold text-muted truncate mt-0.5">{flight.arrivalCity}</div>}
                      </div>
                    </div>

                    {/* Price & CTA */}
                    <div className="w-full md:w-[200px] shrink-0 pl-0 md:pl-6 pt-5 md:pt-0 border-t md:border-t-0 md:border-l border-theme-border flex flex-row md:flex-col justify-between items-center md:items-end md:justify-center gap-3">
                      <div className="text-left md:text-right">
                        <div className="text-3xl font-black text-primary leading-none tracking-tight">
                          {formatMoney(flight.price, flight.currency)}
                        </div>
                        <div className="mt-2 flex flex-wrap justify-start md:justify-end gap-1.5 text-[9px] font-black uppercase tracking-widest text-secondary">
                          {flight.cabinClass && <span className="bg-elevated px-1.5 py-0.5 rounded">{flight.cabinClass.replace('_', ' ')}</span>}
                          {flight.baggage && <span className="bg-elevated px-1.5 py-0.5 rounded">{flight.baggage}</span>}
                        </div>
                      </div>
                      <Button
                        onClick={() => setSelectedFlightForFares(flight)}
                        className="font-black text-[11px] uppercase tracking-widest px-6 py-2.5 rounded-full shadow-sm"
                      >
                        View Fares
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-surface rounded-2xl border border-theme-border py-20 px-6 text-center shadow-sm">
                <Plane className="w-12 h-12 text-muted mx-auto mb-4" />
                <h3 className="text-xl font-black text-primary mb-2">No flights found for this route</h3>
                <p className="text-secondary font-semibold mb-6 max-w-md mx-auto">
                  {urlSource === 'demo'
                    ? 'No scheduled flights match the selected route and date. Try another date or return to dashboard.'
                    : 'No flights available for this route and date right now. Try another date or check scheduled routes.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button onClick={() => executeSearch(addDaysIso(urlDate || todayIso(), 1))} variant="outline" className="font-black uppercase tracking-widest text-xs px-8 py-3 rounded-full">
                    Search Tomorrow
                  </Button>
                  {urlSource !== 'demo' && (
                    <Button onClick={() => executeSearch(urlDate, 'demo')} variant="outline" className="font-black uppercase tracking-widest text-xs px-8 py-3 rounded-full">
                      Check Scheduled Routes
                    </Button>
                  )}
                  <Button onClick={() => navigate('/')} variant="outline" className="font-black uppercase tracking-widest text-xs px-8 py-3 rounded-full">
                    Return to Dashboard
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedFlightForFares && (
        <ViewFaresModal flight={selectedFlightForFares} onClose={() => setSelectedFlightForFares(null)} onBook={handleBook} />
      )}
    </div>
  );
}
