import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { flightService } from '../services/flight.service';
import { Card } from '../components/ui/Card';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';
import AirlineLogo from '../components/flights/AirlineLogo';
import { useSettings } from '../context/SettingsContext';
import { 
  User, 
  Users, 
  Loader2, 
  Plane, 
  Calendar, 
  Clock, 
  Luggage, 
  ShieldCheck, 
  AlertTriangle, 
  ChevronRight,
  ArrowRight
} from 'lucide-react';

const DRAFT_STORAGE_PREFIX = 'smarttrip_flight_draft_';

const createDefaultPassenger = (type = 'ADULT', index = 0) => ({
  type,
  title: type === 'INFANT' || type === 'CHILD' ? 'MSTR' : 'MR',
  firstName: '',
  middleName: '',
  lastName: '',
  dateOfBirth: '',
  gender: 'MALE',
  nationality: 'Indian',
  email: '',
  mobile: '',
  passportNumber: '',
  passportExpiry: '',
  passportIssuingCountry: '',
  frequentFlyerNumber: '',
});

export default function PassengerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { formatMoney } = useSettings();

  const queryParams = new URLSearchParams(location.search);
  const fareIdFromUrl = queryParams.get('fare');

  // ── 1. Draft Hydration from sessionStorage / cross-tab handoff / location.state ─
  const loadStoredDraft = () => {
    try {
      // 1. Cross-tab handoff: consume handoff draft from localStorage if present
      const handoffKey = `smarttrip_flight_handoff_${id}`;
      const handoffRaw = localStorage.getItem(handoffKey);
      if (handoffRaw) {
        // Hydrate this tab's sessionStorage immediately so refresh and downstream steps work
        sessionStorage.setItem(`${DRAFT_STORAGE_PREFIX}${id}`, handoffRaw);
        // Clean up handoff item so it doesn't linger or collide with future searches
        localStorage.removeItem(handoffKey);
        return JSON.parse(handoffRaw);
      }

      // 2. Check current tab's sessionStorage
      const raw = sessionStorage.getItem(`${DRAFT_STORAGE_PREFIX}${id}`);
      if (raw) {
        return JSON.parse(raw);
      }

      return null;
    } catch (e) {
      console.warn('[PassengerDetails] Failed to parse draft from storage', e);
      return null;
    }
  };

  const initialDraft = loadStoredDraft();

  const searchAdults = parseInt(
    queryParams.get('adults') ||
    location.state?.searchContext?.adults ||
    initialDraft?.searchContext?.adults ||
    '1',
    10
  ) || 1;

  const searchChildren = parseInt(
    queryParams.get('children') ||
    location.state?.searchContext?.children ||
    initialDraft?.searchContext?.children ||
    '0',
    10
  ) || 0;

  const searchInfants = parseInt(
    queryParams.get('infants') ||
    location.state?.searchContext?.infants ||
    initialDraft?.searchContext?.infants ||
    '0',
    10
  ) || 0;

  const totalPassengersCount = Math.max(1, searchAdults + searchChildren + searchInfants);

  // Initialize passengers list ensuring it matches the searched passenger count
  const initializePassengersList = () => {
    const sourceList = location.state?.passengers || initialDraft?.passengers || [];
    const singleSource = location.state?.passenger || initialDraft?.passenger;

    const list = [];
    for (let i = 0; i < totalPassengersCount; i += 1) {
      let pType = 'ADULT';
      if (i >= searchAdults && i < searchAdults + searchChildren) {
        pType = 'CHILD';
      } else if (i >= searchAdults + searchChildren) {
        pType = 'INFANT';
      }

      if (sourceList[i]) {
        list.push({ ...createDefaultPassenger(pType, i), ...sourceList[i], type: pType });
      } else if (i === 0 && singleSource) {
        list.push({ ...createDefaultPassenger(pType, 0), ...singleSource, type: pType });
      } else {
        list.push(createDefaultPassenger(pType, i));
      }
    }
    return list;
  };

  const [flight, setFlight] = useState(location.state?.flight || initialDraft?.flight || null);
  const [loading, setLoading] = useState(!flight);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  const [passengers, setPassengers] = useState(initializePassengersList);

  const activeFareId = fareIdFromUrl || location.state?.selectedFare?.id || initialDraft?.selectedFare?.id || 'saver';

  // ── 2. Authoritative Flight Fetching ───────────────────────────────────────
  useEffect(() => {
    const fetchFlight = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await flightService.getFlightDetails(id);
        const fetchedFlight = data?.data?.flight;
        if (!fetchedFlight) {
          throw new Error('Flight details could not be found.');
        }
        setFlight(fetchedFlight);
      } catch (err) {
        console.error('[PassengerDetails] Flight fetch error:', err);
        setError(err.response?.data?.message || err.message || 'Failed to load flight details.');
      } finally {
        setLoading(false);
      }
    };

    if (!flight) {
      fetchFlight();
    }
  }, [id, flight]);

  // Derive authoritative selected fare from flight options
  const resolvedFare = React.useMemo(() => {
    if (!flight) {
      return location.state?.selectedFare || initialDraft?.selectedFare || { id: activeFareId, name: activeFareId.toUpperCase(), price: 0 };
    }
    const matched = flight.fareOptions?.find((f) => f.id === activeFareId);
    if (matched) {
      return {
        id: matched.id,
        name: matched.name,
        price: matched.price,
        cabinBaggage: matched.cabinBaggage,
        checkInBaggage: matched.checkInBaggage,
        cancellationFee: matched.cancellationFee,
        dateChangeFee: matched.dateChangeFee,
      };
    }
    return {
      id: activeFareId,
      name: activeFareId === 'flex' ? 'Flex' : activeFareId === 'standard' ? 'Standard' : 'Saver',
      price: flight.price,
      cabinBaggage: flight.cabinBaggageKg ? `${flight.cabinBaggageKg}kg` : '7kg',
      checkInBaggage: flight.checkInBaggageKg ? `${flight.checkInBaggageKg}kg` : '15kg',
    };
  }, [flight, activeFareId, location.state, initialDraft]);

  // ── 3. Draft Auto-Saving into sessionStorage ──────────────────────────────
  const persistDraft = (updatedPassengers, updatedFlight = flight, updatedFare = resolvedFare) => {
    try {
      const draft = {
        flightId: id,
        flight: updatedFlight,
        selectedFare: updatedFare,
        passenger: updatedPassengers[0],
        passengers: updatedPassengers,
        searchContext: {
          from: updatedFlight?.departureAirport,
          to: updatedFlight?.arrivalAirport,
          date: queryParams.get('date') || updatedFlight?.departureTime,
          adults: searchAdults,
          children: searchChildren,
          infants: searchInfants,
          totalPassengers: totalPassengersCount,
        },
      };
      sessionStorage.setItem(`${DRAFT_STORAGE_PREFIX}${id}`, JSON.stringify(draft));
    } catch (e) {
      console.warn('[PassengerDetails] Error updating draft in sessionStorage', e);
    }
  };

  const handlePassengerChange = (index, field, value) => {
    setError('');
    setValidationErrors((prev) => ({ ...prev, [`${index}_${field}`]: '' }));

    setPassengers((prevList) => {
      const nextList = [...prevList];
      nextList[index] = { ...nextList[index], [field]: value };
      persistDraft(nextList);
      return nextList;
    });
  };

  const isInternational = Boolean(
    flight?.departureCountryCode &&
    flight?.arrivalCountryCode &&
    flight.departureCountryCode !== flight.arrivalCountryCode
  );

  const normalizeIndianMobile = (value) => {
    const compact = String(value || '').trim().replace(/[\s()-]/g, '');
    const local = compact.startsWith('+91')
      ? compact.slice(3)
      : compact.startsWith('91') && compact.length === 12
        ? compact.slice(2)
        : compact;
    return /^[6-9]\d{9}$/.test(local) ? local : null;
  };

  // ── 4. Form Submission & Validation ────────────────────────────────────────
  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const errors = {};

    const normalizedPrimaryMobile = normalizeIndianMobile(passengers[0]?.mobile);

    passengers.forEach((p, index) => {
      const label = `Passenger ${index + 1}`;

      if (!p.title) errors[`${index}_title`] = 'Title is required';
      if (!p.firstName?.trim()) errors[`${index}_firstName`] = `${label} first name is required`;
      if (!p.lastName?.trim()) errors[`${index}_lastName`] = `${label} last name is required`;
      if (!p.dateOfBirth) {
        errors[`${index}_dateOfBirth`] = `${label} date of birth is required`;
      } else if (new Date(p.dateOfBirth) >= new Date()) {
        errors[`${index}_dateOfBirth`] = 'Date of birth must be in the past';
      }
      if (!p.nationality?.trim()) errors[`${index}_nationality`] = 'Nationality is required';

      // Primary passenger contact verification
      if (index === 0) {
        if (!p.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) {
          errors['0_email'] = 'Valid email is required for booking updates';
        }
        if (!normalizedPrimaryMobile) {
          errors['0_mobile'] = 'Valid 10-digit Indian mobile number required';
        }
      } else if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) {
        errors[`${index}_email`] = 'Invalid email address';
      }

      // International passport verification
      if (isInternational) {
        if (!p.passportNumber?.trim()) errors[`${index}_passportNumber`] = 'Passport number is required';
        if (!p.passportExpiry) {
          errors[`${index}_passportExpiry`] = 'Passport expiry is required';
        } else if (p.passportExpiry <= new Date().toISOString().slice(0, 10)) {
          errors[`${index}_passportExpiry`] = 'Passport must not be expired';
        }
        if (!p.passportIssuingCountry?.trim()) errors[`${index}_passportIssuingCountry`] = 'Issuing country is required';
      }
    });

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setError('Please resolve the highlighted passenger fields before continuing.');
      return;
    }

    const sanitizedPassengers = passengers.map((p, idx) => {
      if (idx === 0) {
        return { ...p, mobile: normalizedPrimaryMobile };
      }
      return {
        ...p,
        email: p.email?.trim() || passengers[0].email,
        mobile: p.mobile ? normalizeIndianMobile(p.mobile) || passengers[0].mobile : passengers[0].mobile,
      };
    });

    // Save final validated passengers into sessionStorage
    persistDraft(sanitizedPassengers, flight, resolvedFare);

    navigate(`/flights/${encodeURIComponent(id)}/addons`, {
      state: {
        passenger: sanitizedPassengers[0],
        passengers: sanitizedPassengers,
        flight,
        selectedFare: resolvedFare,
        searchContext: {
          adults: searchAdults,
          children: searchChildren,
          infants: searchInfants,
          totalPassengers: totalPassengersCount,
          date: queryParams.get('date') || flight?.departureTime,
        },
      },
    });
  };

  // ── 5. Render Loading & Recovery Screens ───────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[60vh] gap-3">
        <Loader2 className="h-10 w-10 text-brand-600 animate-spin" />
        <p className="text-sm font-bold text-slate-500">Loading flight & fare details...</p>
      </div>
    );
  }

  if (error && !flight) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="bg-surface border border-red-200 dark:border-red-900/50 rounded-2xl p-8 shadow-sm">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-black text-primary mb-2">Flight Unavailable</h2>
          <p className="text-secondary text-sm mb-6">{error || 'This flight offer is no longer available or could not be loaded.'}</p>
          <Button onClick={() => navigate('/flights')} className="font-bold text-xs uppercase tracking-widest px-6 py-3 rounded-full">
            Return to Flight Search
          </Button>
        </div>
      </div>
    );
  }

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

  const formatDate = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* ── Breadcrumb / Step Indicator ─────────────────────────────────── */}
      <div className="mb-6 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
        <span className="hover:text-primary cursor-pointer" onClick={() => navigate(-1)}>Flights</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-600 dark:text-brand-400">Passenger Details</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span>Add-ons</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span>Review</span>
      </div>

      <div className="mb-6">
        <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Passenger Details</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">
          Enter traveler information as it appears on official government-issued ID.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 rounded-xl flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
          <div className="text-sm font-semibold">{error}</div>
        </div>
      )}

      {/* ── FLIGHT & SELECTED FARE SUMMARY CARD ──────────────────────────── */}
      {flight && (
        <div className="mb-8 bg-surface rounded-2xl border border-theme-border shadow-sm overflow-hidden">
          <div className="bg-slate-50/80 dark:bg-slate-900/40 px-6 py-4 border-b border-theme-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AirlineLogo logoUrl={flight.airlineLogoUrl} airlineCode={flight.airlineCode} airlineName={flight.airline} className="w-9 h-9" />
              <div>
                <div className="font-black text-primary text-base">{flight.airline || flight.airlineCode}</div>
                <div className="text-xs font-bold uppercase tracking-widest text-secondary">{flight.flightNumber}</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {flight.source === 'Live' ? (
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Live GDS
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1.5" title="Simulated demo flight. Not bookable on live GDS.">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                  Demo Flight
                </span>
              )}
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                {resolvedFare.name} Fare
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-secondary border border-theme-border">
                {totalPassengersCount} Traveler{totalPassengersCount > 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {/* Demo Sandbox Alert Banner */}
          {flight.source !== 'Live' && (
            <div className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>Simulated Demo Flight: This flight is test sandbox inventory and cannot be ticketed on live airlines.</span>
            </div>
          )}

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Timeline */}
            <div className="md:col-span-2 flex items-center justify-between gap-4">
              <div>
                <div className="text-2xl font-black text-primary tracking-tight">{formatTime(flight.departureTime)}</div>
                <div className="text-xs font-bold text-secondary uppercase mt-0.5">{flight.departureAirport}</div>
                <div className="text-[11px] font-semibold text-muted">{flight.departureCity}</div>
                <div className="text-[10px] font-medium text-muted mt-1">{formatDate(flight.departureTime)}</div>
              </div>

              <div className="flex-1 flex flex-col items-center px-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-secondary mb-1">{flight.duration}</span>
                <div className="w-full relative flex items-center justify-center">
                  <div className="w-full h-[2px] bg-theme-border"></div>
                  <Plane className="w-4 h-4 text-brand-600 dark:text-brand-400 absolute" />
                </div>
                <span className="text-[10px] font-bold text-muted mt-1.5">{flight.stops === 0 ? 'Non-stop' : `${flight.stops} Stop`}</span>
              </div>

              <div className="text-right">
                <div className="text-2xl font-black text-primary tracking-tight">{formatTime(flight.arrivalTime)}</div>
                <div className="text-xs font-bold text-secondary uppercase mt-0.5">{flight.arrivalAirport}</div>
                <div className="text-[11px] font-semibold text-muted">{flight.arrivalCity}</div>
                <div className="text-[10px] font-medium text-muted mt-1">{formatDate(flight.arrivalTime)}</div>
              </div>
            </div>

            {/* Price & Fare Details */}
            <div className="border-t md:border-t-0 md:border-l border-theme-border pt-4 md:pt-0 md:pl-6 flex flex-col justify-center">
              <div className="text-xs font-bold uppercase tracking-widest text-muted">Selected Fare</div>
              <div className="text-2xl font-black text-brand-600 dark:text-brand-400 mt-1">
                {formatMoney(resolvedFare.price, flight.currency)}
                <span className="text-xs text-secondary font-semibold ml-1">/ traveler</span>
              </div>
              <div className="mt-2 space-y-1 text-xs text-secondary font-medium">
                <div className="flex items-center gap-1.5">
                  <Luggage className="w-3.5 h-3.5 text-muted" />
                  <span>Cabin: {resolvedFare.cabinBaggage || '7kg'} • Check-in: {resolvedFare.checkInBaggage || '15kg'}</span>
                </div>
                {resolvedFare.cancellationFee && (
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5 text-green-500" />
                    <span>Cancellation: {resolvedFare.cancellationFee}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── PASSENGER INPUT FORMS ───────────────────────────────────────── */}
      <form onSubmit={handleSubmit} noValidate>
        {passengers.map((p, idx) => {
          const isPrimary = idx === 0;
          const pLabel = isPrimary
            ? 'Primary Passenger (Adult)'
            : `Passenger ${idx + 1} (${p.type === 'CHILD' ? 'Child' : p.type === 'INFANT' ? 'Infant' : 'Adult'})`;

          return (
            <Card key={`passenger_${idx}`} className="mb-8 overflow-hidden border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="bg-white dark:bg-slate-900 px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 rounded-lg">
                    {isPrimary ? <User className="w-5 h-5" /> : <Users className="w-5 h-5" />}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">{pLabel}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {isPrimary
                        ? 'Contact information below will receive booking confirmations and e-tickets.'
                        : 'Please provide exact details as shown on government ID.'}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-black uppercase tracking-wider text-muted px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded">
                  {p.type}
                </span>
              </div>

              <div className="p-6 bg-slate-50/40 dark:bg-slate-950/20">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-5 gap-x-5">
                  <div className="lg:col-span-1">
                    <Select
                      label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Title</span>}
                      value={p.title}
                      onChange={(e) => handlePassengerChange(idx, 'title', e.target.value)}
                      className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    >
                      <option value="MR">Mr</option>
                      <option value="MS">Ms</option>
                      <option value="MRS">Mrs</option>
                      <option value="MSTR">Master</option>
                      <option value="MX">Mx</option>
                    </Select>
                  </div>

                  <div className="lg:col-span-1">
                    <Input
                      label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">First Name *</span>}
                      required
                      value={p.firstName}
                      onChange={(e) => handlePassengerChange(idx, 'firstName', e.target.value)}
                      placeholder="e.g. John"
                      error={validationErrors[`${idx}_firstName`]}
                      className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    />
                  </div>

                  <div className="lg:col-span-1">
                    <Input
                      label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Middle Name</span>}
                      value={p.middleName}
                      onChange={(e) => handlePassengerChange(idx, 'middleName', e.target.value)}
                      placeholder="Optional"
                      className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    />
                  </div>

                  <div className="lg:col-span-1">
                    <Input
                      label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Last Name *</span>}
                      required
                      value={p.lastName}
                      onChange={(e) => handlePassengerChange(idx, 'lastName', e.target.value)}
                      placeholder="e.g. Doe"
                      error={validationErrors[`${idx}_lastName`]}
                      className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    />
                  </div>

                  <div className="lg:col-span-1">
                    <Input
                      label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Date of Birth *</span>}
                      type="date"
                      required
                      value={p.dateOfBirth}
                      onChange={(e) => handlePassengerChange(idx, 'dateOfBirth', e.target.value)}
                      error={validationErrors[`${idx}_dateOfBirth`]}
                      className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    />
                  </div>

                  <div className="lg:col-span-1">
                    <Select
                      label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Gender *</span>}
                      value={p.gender}
                      onChange={(e) => handlePassengerChange(idx, 'gender', e.target.value)}
                      className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </Select>
                  </div>

                  <div className="lg:col-span-1">
                    <Input
                      label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Nationality *</span>}
                      required
                      value={p.nationality}
                      onChange={(e) => handlePassengerChange(idx, 'nationality', e.target.value)}
                      error={validationErrors[`${idx}_nationality`]}
                      className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    />
                  </div>

                  <div className="lg:col-span-1">
                    <Input
                      label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Frequent Flyer</span>}
                      value={p.frequentFlyerNumber}
                      onChange={(e) => handlePassengerChange(idx, 'frequentFlyerNumber', e.target.value)}
                      placeholder="Optional"
                      className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    />
                  </div>

                  {/* Primary Passenger Contact Fields */}
                  {isPrimary && (
                    <>
                      <div className="sm:col-span-2 lg:col-span-2">
                        <Input
                          label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Email Address *</span>}
                          type="email"
                          required
                          value={p.email}
                          onChange={(e) => handlePassengerChange(idx, 'email', e.target.value)}
                          placeholder="e.g. traveler@example.com"
                          error={validationErrors['0_email']}
                          className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                        />
                      </div>

                      <div className="sm:col-span-2 lg:col-span-2">
                        <Input
                          label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Mobile Number (India) *</span>}
                          required
                          value={p.mobile}
                          onChange={(e) => handlePassengerChange(idx, 'mobile', e.target.value)}
                          placeholder="+91 98765 43210"
                          error={validationErrors['0_mobile']}
                          className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                        />
                      </div>
                    </>
                  )}

                  {/* International Flight Passport Fields */}
                  {isInternational && (
                    <div className="col-span-1 sm:col-span-2 lg:col-span-4 mt-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div>
                          <Input
                            label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Passport Number *</span>}
                            required
                            value={p.passportNumber}
                            onChange={(e) => handlePassengerChange(idx, 'passportNumber', e.target.value)}
                            error={validationErrors[`${idx}_passportNumber`]}
                            className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                          />
                        </div>
                        <div>
                          <Input
                            label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Passport Expiry *</span>}
                            type="date"
                            required
                            value={p.passportExpiry}
                            onChange={(e) => handlePassengerChange(idx, 'passportExpiry', e.target.value)}
                            error={validationErrors[`${idx}_passportExpiry`]}
                            className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                          />
                        </div>
                        <div>
                          <Input
                            label={<span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Issuing Country *</span>}
                            required
                            value={p.passportIssuingCountry}
                            onChange={(e) => handlePassengerChange(idx, 'passportIssuingCountry', e.target.value)}
                            error={validationErrors[`${idx}_passportIssuingCountry`]}
                            className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })}

        {/* ── Footer Navigation Actions ───────────────────────────────────── */}
        <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-4 mt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto px-6 py-3 text-sm font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
          >
            Back to Flight Results
          </button>
          <button
            type="submit"
            className="w-full sm:w-auto px-8 py-3 text-sm font-bold text-white bg-brand-600 hover:bg-brand-500 shadow-md hover:shadow-lg rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <span>Continue to Add-ons</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
