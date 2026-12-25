import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { flightService } from '../services/flight.service';
import { bookingService } from '../services/booking.service';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Loader2, AlertTriangle, CheckCircle } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import AirlineLogo from '../components/flights/AirlineLogo';
import DemoCheckoutModal from '../components/checkout/DemoCheckoutModal';
import {
  EXTRA_BAGGAGE_PRICES,
  computeSeatPricingBreakdown,
  mealPriceFor,
  reconcileSelectedFare,
} from '../utils/seatMapConfig';

export default function BookingReview() {
  const { t, formatMoney } = useSettings();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const loadDraft = () => {
    try {
      const raw = sessionStorage.getItem(`smarttrip_flight_draft_${id}`);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('[BookingReview] Failed to load draft from sessionStorage:', e);
      return null;
    }
  };

  const draft = loadDraft();
  const urlFareId = new URLSearchParams(location.search).get('fare');
  const passenger = location.state?.passenger || draft?.passenger || draft?.passengers?.[0] || null;
  const passengers = location.state?.passengers || draft?.passengers || (passenger ? [passenger] : []);
  const rawSelectedFare = location.state?.selectedFare || draft?.selectedFare || null;
  const searchContext = location.state?.searchContext || draft?.searchContext || null;

  const rawAddOns = location.state?.addOns || draft?.addOns || {
    seat: '',
    extraBaggageKg: 0,
    meal: 'NONE',
    addOnsTotal: 0,
  };

  const mealLabels = {
    NONE: 'No meal',
    VEG_SANDWICH: 'Veg Sandwich',
    VEG_BIRYANI: 'Veg Biryani',
    VEG_MEAL: 'Veg Meal',
    CHICKEN_MEAL: 'Chicken Meal',
    NON_VEG_SANDWICH: 'Non-Veg Sandwich',
    JAIN_MEAL: 'Jain Meal',
    GLUTEN_FREE: 'Gluten-Free',
    WATER: 'Water',
    TEA_COFFEE: 'Tea/Coffee',
  };

  const [flight, setFlight] = useState(location.state?.flight || draft?.flight || null);
  const [loading, setLoading] = useState(!flight);
  const [error, setError] = useState('');

  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [seatConflictError, setSeatConflictError] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  /*
   * Prevent duplicate booking/payment requests while
   * the current operation is running.
   */
  const isSubmitting = useRef(false);

  /*
   * Keep the created booking ID in case payment fails.
   *
   * This prevents creating multiple bookings if the user
   * retries payment after a failed/cancelled checkout.
   */
  const pendingBookingId = useRef(null);
  const pendingFingerprintRef = useRef(null);
  const [hasPendingRetry, setHasPendingRetry] = useState(false);

  const isInternational = Boolean(
    flight?.departureCountryCode &&
      flight?.arrivalCountryCode &&
      flight.departureCountryCode !== flight.arrivalCountryCode
  );

  useEffect(() => {
    if (!passenger) {
      setLoading(false);
      return;
    }

    if (flight && Array.isArray(flight.fareOptions) && flight.fareOptions.length > 0) {
      setLoading(false);
      return;
    }

    const fetchFlight = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await flightService.getFlightDetails(id);

        if (!data?.data?.flight) {
          throw new Error('Flight details not found');
        }

        setFlight(data.data.flight);
      } catch (err) {
        console.error('[Booking Review] Flight details error:', err);

        setError(
          err.response?.data?.message ||
            err.message ||
            'Failed to load flight details'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFlight();
  }, [id, passenger, flight]);

  const selectedFare = React.useMemo(
    () => reconcileSelectedFare(flight, rawSelectedFare, urlFareId),
    [flight, rawSelectedFare, urlFareId]
  );

  const passengerCountSafe = Math.max(1, Array.isArray(passengers) && passengers.length > 0 ? passengers.length : 1);
  const addOns = React.useMemo(() => {
    const activeFareId = selectedFare?.id || 'saver';
    const seatTokens = String(rawAddOns.seat || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const seatMap = rawAddOns.passengerSeats || Object.fromEntries(seatTokens.map((code, idx) => [idx, code]));
    const seatPrice = computeSeatPricingBreakdown(seatMap, activeFareId).totalSeatCost;
    const extraBaggageKg = Number(rawAddOns.extraBaggageKg || 0);
    const baggagePrice = EXTRA_BAGGAGE_PRICES[extraBaggageKg] || 0;
    const mealCode = String(rawAddOns.meal || 'NONE').toUpperCase();
    const mealPrice = mealPriceFor(mealCode, activeFareId) * passengerCountSafe;
    const addOnsTotal = seatPrice + baggagePrice + mealPrice;
    return {
      ...rawAddOns,
      seat: seatTokens.join(', '),
      extraBaggageKg,
      meal: mealCode,
      seatPrice,
      baggagePrice,
      mealPrice,
      addOnsTotal,
      includedCabin: selectedFare?.cabinBaggage || rawAddOns.includedCabin || (flight?.cabinBaggageKg ? `${flight.cabinBaggageKg}kg` : '7kg'),
      includedCheckIn: selectedFare?.checkInBaggage || rawAddOns.includedCheckIn || (flight?.checkInBaggageKg ? `${flight.checkInBaggageKg}kg` : '15kg'),
    };
  }, [rawAddOns, selectedFare, passengerCountSafe, flight]);

  const bookingFingerprint = `${id}|${selectedFare?.id || 'saver'}|${addOns.seat || ''}|${addOns.extraBaggageKg || 0}|${addOns.meal || 'NONE'}|${passengerCountSafe}`;

  useEffect(() => {
    if (pendingFingerprintRef.current && pendingFingerprintRef.current !== bookingFingerprint) {
      pendingBookingId.current = null;
      setHasPendingRetry(false);
    }
    try {
      const saved = JSON.parse(sessionStorage.getItem(`smarttrip_pending_booking_${id}`) || 'null');
      if (saved?.bookingId && saved?.fingerprint === bookingFingerprint && !pendingBookingId.current) {
        pendingBookingId.current = saved.bookingId;
        pendingFingerprintRef.current = saved.fingerprint;
        setHasPendingRetry(true);
      }
    } catch {
      // ignore storage read errors
    }
  }, [id, bookingFingerprint]);

  const formatFlightTime = (isoString) => {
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

  const executeFlightBookingAndPay = async (demoDetails = {}) => {
    let bookingId = pendingBookingId.current;

    if (!bookingId) {
      const payload = {
        flightId: id,
        fareId: selectedFare?.id || 'saver',
        passengerData: Array.isArray(passengers) && passengers.length > 0 ? passengers : [passenger],
        addOns: {
          seat: addOns.seat || '',
          extraBaggageKg: Number(addOns.extraBaggageKg || 0),
          meal: addOns.meal || 'NONE',
        },
      };

      try {
        const response = await bookingService.createBooking(payload);
        bookingId = response?.data?.booking?.id;
      } catch (createErr) {
        const statusCode = createErr?.response?.status;
        const msg = createErr?.response?.data?.message || createErr?.message || '';
        if (statusCode === 409 || /seat has already been booked/i.test(msg)) {
          setSeatConflictError(true);
          setBookingError(msg || 'This seat has already been booked. Please select another seat.');
          setCheckoutOpen(false);
        }
        throw createErr;
      }
      if (!bookingId) {
        throw new Error('Booking was created but no booking ID was returned.');
      }
      pendingBookingId.current = bookingId;
      pendingFingerprintRef.current = bookingFingerprint;
      setHasPendingRetry(true);
      try {
        sessionStorage.setItem(
          `smarttrip_pending_booking_${id}`,
          JSON.stringify({ bookingId, fingerprint: bookingFingerprint })
        );
      } catch {
        // ignore storage errors
      }
    }

    const primaryPax = Array.isArray(passengers) && passengers.length > 0 ? passengers[0] : passenger;
    const checkoutPayload = {
      ...demoDetails,
      description: `SmartTrip Flight ${flight?.flightNumber || ''} (${flight?.departureAirport || ''} -> ${flight?.arrivalAirport || ''})`,
      prefill: {
        name: [primaryPax?.firstName, primaryPax?.lastName].filter(Boolean).join(' ').trim(),
        email: primaryPax?.email || undefined,
        contact: primaryPax?.mobile || undefined,
      },
    };

    await bookingService.payBooking(bookingId, checkoutPayload);

    const confirmed = await bookingService.getBookingDetails(bookingId);
    const confirmedBooking = confirmed?.data?.booking;
    if (!confirmedBooking) {
      throw new Error('Payment completed but booking confirmation could not be loaded.');
    }
    if (confirmedBooking.status && confirmedBooking.status !== 'CONFIRMED') {
      throw new Error(
        `Payment was processed but booking status is ${confirmedBooking.status}. Please check My Trips before retrying.`
      );
    }

    const latestPayment = Array.isArray(confirmedBooking.payments) ? confirmedBooking.payments[0] : null;
    return {
      id: confirmedBooking.id,
      bookingId: confirmedBooking.id,
      bookingReference: confirmedBooking.bookingReference,
      transactionId: latestPayment?.transactionId || latestPayment?.razorpayPaymentId || null,
      paymentStatus: latestPayment?.status || 'COMPLETED',
    };
  };

  const checkBookingPaymentStatus = async () => {
    if (!pendingBookingId.current) return null;
    const res = await bookingService.getBookingDetails(pendingBookingId.current);
    const b = res?.data?.booking;
    if (!b) return null;
    const latestPayment = Array.isArray(b.payments) ? b.payments[0] : null;
    return {
      bookingId: b.id,
      bookingReference: b.bookingReference,
      bookingStatus: b.status,
      paymentStatus: latestPayment?.status || 'PENDING',
      transactionId: latestPayment?.transactionId || latestPayment?.razorpayPaymentId || null,
    };
  };

  const handleCheckoutComplete = (confirmed) => {
    setCheckoutOpen(false);
    pendingBookingId.current = null;
    pendingFingerprintRef.current = null;
    setHasPendingRetry(false);
    try {
      sessionStorage.removeItem(`smarttrip_flight_draft_${id}`);
      sessionStorage.removeItem(`smarttrip_pending_booking_${id}`);
    } catch (e) {
      console.warn('[BookingReview] Failed to remove draft from sessionStorage', e);
    }
    if (confirmed?.bookingId) {
      navigate(`/my-trips/${confirmed.bookingId}`, { state: { newBooking: true } });
    }
  };

  const handleConfirmBooking = async () => {
    if (isSubmitting.current) return;

    if (!agreed) {
      setBookingError(
        'You must agree to the terms and conditions.'
      );
      return;
    }

    isSubmitting.current = true;
    setBookingLoading(true);
    setBookingError('');
    setSeatConflictError(false);

    try {
      const modeRes = await bookingService.getPaymentMode();
      const modeData = modeRes?.data || {};
      if (modeData.mode === 'UNAVAILABLE') {
        const missingList = Array.isArray(modeData.missingConfig) && modeData.missingConfig.length > 0
          ? ` Missing configuration: ${modeData.missingConfig.join(', ')}.`
          : '';
        throw new Error(`Payment gateway is unavailable.${missingList}`);
      }
      if (modeData.mode === 'MOCK') {
        setCheckoutOpen(true);
        return;
      }

      const confirmed = await executeFlightBookingAndPay();
      handleCheckoutComplete(confirmed);
    } catch (err) {
      console.error(
        '[Confirm Flight Booking Error]:',
        err
      );
      setBookingError(
        err.response?.data?.message ||
          err.message ||
          'Failed to complete booking. Please try again.'
      );
    } finally {
      isSubmitting.current = false;
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-20 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
        <p className="text-sm font-bold text-slate-500">Loading booking review...</p>
      </div>
    );
  }

  if (!passenger) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="bg-surface border border-theme-border rounded-2xl p-8 shadow-sm">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-black text-primary mb-2">Booking Session Incomplete</h2>
          <p className="text-secondary text-sm mb-6">
            Passenger information is required to complete this reservation.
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

  if (error || !flight) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="bg-surface border border-red-200 dark:border-red-900/50 rounded-2xl p-8 shadow-sm">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-black text-primary mb-2">Flight Unavailable</h2>
          <p className="text-secondary text-sm mb-6">{error || 'Flight details are unavailable.'}</p>
          <Button onClick={() => navigate('/flights')} className="font-bold text-xs uppercase tracking-widest px-6 py-3 rounded-full">
            Return to Flight Search
          </Button>
        </div>
      </div>
    );
  }

  const passengerCount = Array.isArray(passengers) && passengers.length > 0 ? passengers.length : 1;
  const baseFarePerPassenger = Number(selectedFare?.price ?? flight.price ?? 0);
  const totalBaseFare = baseFarePerPassenger * passengerCount;
  const taxes = 45;
  const addOnsTotal = Number(addOns.addOnsTotal || 0);

  /*
   * This total is for display only.
   * The backend independently calculates the actual
   * booking amount before creating the Payment record.
   */
  const displayedTotal = totalBaseFare + taxes + addOnsTotal;

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6">

      {/* PAGE HEADER */}

      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-end">

        <div>

          <h1 className="text-2xl font-bold font-heading text-primary">
            {t('booking.review.title')}
          </h1>

          <p className="text-muted text-sm mt-1">
            Please review your itinerary and passenger details before confirming.
          </p>

        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            navigate(
              `/flights/${encodeURIComponent(id)}/passenger?fare=${encodeURIComponent(selectedFare?.id || 'saver')}`,
              {
                state: {
                  passenger,
                  passengers,
                  flight,
                  addOns,
                  selectedFare,
                  searchContext,
                },
              }
            )
          }
        >
          Back to Passenger Details
        </Button>

      </div>

      {/* BOOKING ERROR */}

      {bookingError && (
        <div
          role="alert"
          data-testid="booking-review-error"
          className="mb-6 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />

            <div className="font-medium text-sm leading-relaxed">
              {bookingError}

              {hasPendingRetry && !seatConflictError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  Your booking is still saved as pending.
                  You can retry the payment without creating
                  another booking.
                </p>
              )}
            </div>
          </div>

          {seatConflictError && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                navigate(
                  `/flights/${encodeURIComponent(id)}/addons?fare=${encodeURIComponent(selectedFare?.id || 'saver')}`,
                  {
                    state: {
                      passenger,
                      passengers,
                      flight,
                      selectedFare,
                      addOns,
                      searchContext,
                    },
                  }
                )
              }
              className="shrink-0 border-red-300 text-red-700 hover:bg-red-100 dark:border-red-700 dark:text-red-200 dark:hover:bg-red-900/40"
            >
              Choose Another Seat
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* =====================================================
            LEFT CONTENT
        ====================================================== */}

        <div className="lg:col-span-2 space-y-6">

          {/* SELECTED FLIGHT */}

          <Card className="shadow-sm border-theme-border">

            <CardHeader
              title="Selected Flight"
              className="mb-4 pb-4 border-b border-theme-border"
            />

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

              <div className="flex items-start gap-4">
                <AirlineLogo
                  logoUrl={flight.airlineLogoUrl}
                  airlineCode={flight.airlineCode}
                  airlineName={flight.airline}
                  className="w-10 h-10"
                />

                <div>

                  <p className="font-bold text-primary text-base">
                    {flight.airline}
                  </p>

                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-sm font-medium text-secondary">
                      {flight.flightNumber}
                    </p>
                    {flight.source === 'Live' && (
                      <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        Live GDS
                      </span>
                    )}
                  </div>

                </div>

              </div>

              <div className="text-left sm:text-right">

                <p className="font-bold text-primary">
                  {new Date(
                    flight.departureTime
                  ).toLocaleDateString(
                    'en-GB',
                    {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    }
                  )}
                </p>

                <p className="text-sm font-medium text-secondary">
                  {String(
                    flight.cabinClass || ''
                  ).replace('_', ' ')}
                </p>

              </div>

            </div>

            <div className="mt-6 flex items-center justify-between bg-elevated/60 rounded-lg p-4 border border-theme-border">

              <div className="flex-1">

                <p className="text-2xl font-black text-primary">
                  {formatFlightTime(flight.departureTime)}
                </p>

                <p className="font-bold text-primary mt-1">
                  {flight.departureAirport}
                </p>

                <p className="text-sm text-secondary">
                  {flight.departureCity}
                </p>

              </div>

              <div className="flex-[2] px-4 flex flex-col items-center">

                <p className="text-xs font-semibold text-muted mb-2">
                  {flight.duration ||
                    'Duration unavailable'}
                </p>

                <div className="w-full relative flex items-center justify-center">

                  <div className="h-[2px] bg-slate-200 dark:bg-slate-700 w-full absolute rounded-full" />

                  <div className="relative bg-surface px-2 text-brand-500">

                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17.8 19.2 16 11l-3.5 3.5C10 17 8 17 5.5 17c-.7 0-1.4-.1-2.1-.2L5 15l2.5-7.5C8 6 10 5 12 5h4l2 6 3 1.5c1.3.7 2 2 2 3.5s-.7 2.8-2 3.5l-3.2 1.2c-.3 0-.6-.1-.7-.3z" />
                    </svg>

                  </div>

                </div>

                <p className="text-xs font-bold text-brand-600 mt-2">
                  {flight.stops === 0
                    ? 'Non-stop'
                    : `${flight.stops} stop${flight.stops === 1 ? '' : 's'}${
                        flight.stopoverAirport
                          ? ` via ${flight.stopoverCity ? `${flight.stopoverCity} (${flight.stopoverAirport})` : flight.stopoverAirport}`
                          : ''
                      }`}
                </p>
                {flight.stops > 0 && flight.layoverDuration && (
                  <p className="text-[11px] font-medium text-muted mt-0.5">
                    Layover: {flight.layoverDuration}
                  </p>
                )}

              </div>

              <div className="flex-1 text-right">

                <p className="text-2xl font-black text-primary">
                  {formatFlightTime(flight.arrivalTime)}
                </p>

                <p className="font-bold text-primary mt-1">
                  {flight.arrivalAirport}
                </p>

                <p className="text-sm text-secondary">
                  {flight.arrivalCity}
                </p>

              </div>

            </div>

            {flight.stops > 0 && (Array.isArray(flight.segments) && flight.segments.length > 1 || flight.stopoverAirportName || flight.layoverNote) && (
              <div className="mt-4 pt-3 border-t border-theme-border space-y-2 text-xs text-secondary">
                {(flight.stopoverAirportName || flight.layoverNote) && (
                  <p className="font-medium text-primary">
                    {flight.stopoverAirportName ? `Connection: ${flight.stopoverAirportName}` : ''}
                    {flight.layoverNote ? ` · ${flight.layoverNote}` : ''}
                  </p>
                )}
                {Array.isArray(flight.segments) && flight.segments.length > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {flight.segments.map((seg, idx) => (
                      <div key={`${seg.flightNumber || idx}-${idx}`} className="bg-elevated rounded-lg px-3 py-2 border border-theme-border flex items-center justify-between gap-2">
                        <span className="font-semibold text-primary">
                          Leg {idx + 1}: {seg.flightNumber || flight.flightNumber} ({seg.departureAirport} → {seg.arrivalAirport})
                        </span>
                        {seg.duration && <span className="text-muted shrink-0">{seg.duration}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </Card>

          {/* PASSENGER DETAILS */}

          <Card className="shadow-sm border-theme-border">

            <CardHeader
              title={`Passenger Details (${passengers.length} Traveler${passengers.length > 1 ? 's' : ''})`}
              className="mb-4 pb-4 border-b border-theme-border"
            />

            <div className="divide-y divide-slate-100 dark:divide-slate-800 space-y-5">
              {passengers.map((p, idx) => (
                <div key={`rev_p_${idx}`} className={idx > 0 ? 'pt-5' : ''}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-black uppercase tracking-wider text-brand-600 dark:text-brand-400">
                      {idx === 0 ? 'Primary Passenger' : `Passenger ${idx + 1}`} ({p.type || 'Adult'})
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-4 text-sm">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-0.5">
                        Full Name
                      </p>
                      <p className="font-bold text-primary">
                        {[p.title, p.firstName, p.middleName, p.lastName].filter(Boolean).join(' ')}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-0.5">
                        Date of Birth
                      </p>
                      <p className="font-bold text-primary">
                        {p.dateOfBirth ? new Date(p.dateOfBirth).toLocaleDateString('en-GB') : '--'}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-0.5">
                        Gender / Nationality
                      </p>
                      <p className="font-bold text-primary">
                        {p.gender} • {p.nationality}
                      </p>
                    </div>

                    {idx === 0 && (
                      <div className="md:col-span-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-0.5">
                          Contact
                        </p>
                        <p className="font-bold text-primary">
                          {p.email} <span className="text-muted mx-1">|</span> {p.mobile}
                        </p>
                      </div>
                    )}

                    {isInternational && p.passportNumber && (
                      <div className="col-span-2 md:col-span-3 pt-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-0.5">
                          Passport Number
                        </p>
                        <p className="font-bold text-primary">
                          {p.passportNumber} ({p.passportIssuingCountry || 'N/A'})
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </Card>

          {/* ADD-ONS */}

          <Card className="shadow-sm border-theme-border">

            <CardHeader
              title="Add-ons"
              className="mb-4 pb-4 border-b border-theme-border"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">

              <div className="flex flex-col p-3 rounded-lg bg-surface border border-slate-100 dark:border-slate-800">

                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  {t('booking.review.seat')}
                </p>

                <p className="font-bold text-primary">
                  {addOns.seat
                    ? `${addOns.seat} · ${formatMoney(
                        addOns.seatPrice || 0,
                        flight.currency
                      )}`
                    : t('common.none')}
                </p>

              </div>

              <div className="flex flex-col p-3 rounded-lg bg-surface border border-theme-border">

                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  {t('booking.review.meal')}
                </p>

                <p className="font-bold text-primary">

                  {mealLabels[addOns.meal] ||
                    'No meal'}

                  {addOns.meal &&
                    addOns.meal !== 'NONE' &&
                    ` · ${formatMoney(
                      addOns.mealPrice || 0,
                      flight.currency
                    )}`}

                </p>

              </div>

              <div className="flex flex-col p-3 rounded-lg bg-surface border border-slate-100 dark:border-slate-800">

                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  Included Baggage
                </p>

                <p className="font-bold text-primary">

                  Cabin:{' '}

                  <span className="font-medium text-secondary">
                    {addOns.includedCabin ||
                      flight.baggage ||
                      'See fare rules'}
                  </span>

                </p>

                <p className="font-bold text-primary mt-1">

                  Check-in:{' '}

                  <span className="font-medium text-secondary">
                    {addOns.includedCheckIn ||
                      'See fare rules'}
                  </span>

                </p>

              </div>

              <div className="flex flex-col p-3 rounded-lg bg-surface border border-theme-border">

                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  Fare Policies ({selectedFare?.name || 'Saver'})
                </p>

                <p className="font-bold text-primary">
                  Cancellation:{' '}
                  <span className="font-medium text-secondary">
                    {selectedFare?.cancellationFee || flight?.fareConditions?.cancellationFee || 'Check rules'}
                  </span>
                </p>

                <p className="font-bold text-primary mt-1">
                  Date Change:{' '}
                  <span className="font-medium text-secondary">
                    {selectedFare?.dateChangeFee || flight?.fareConditions?.dateChangeFee || 'Check rules'}
                  </span>
                </p>

              </div>

              <div className="flex flex-col p-3 rounded-lg bg-surface border border-theme-border md:col-span-2">

                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  Extra Baggage
                </p>

                <p className="font-bold text-primary">

                  {addOns.extraBaggageKg
                    ? `${addOns.extraBaggageKg} kg · ${formatMoney(
                        addOns.baggagePrice || 0,
                        flight.currency
                      )}`
                    : 'None'}

                </p>

              </div>

            </div>

          </Card>

        </div>

        {/* =====================================================
            RIGHT — PRICE SUMMARY
        ====================================================== */}

        <div className="lg:col-span-1">

          <Card className="sticky top-6 shadow-md border-theme-border">

            <h3 className="font-black text-xl text-primary mb-5">
              {t('booking.review.fare')}
            </h3>

            <div className="space-y-3 text-sm font-medium text-secondary mb-6">

              {/* BASE FARE */}

              <div className="flex justify-between items-center gap-4">

                <span>
                  Base Fare ({passengerCount}x Traveler{passengerCount > 1 ? 's' : ''}) -{' '}
                  <span className="font-bold text-primary">{selectedFare?.name || 'Saver'}</span>
                </span>

                <span className="font-bold text-primary whitespace-nowrap">

                  {formatMoney(
                    totalBaseFare,
                    flight.currency
                  )}

                </span>

              </div>

              {/* TAXES */}

              <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-700">

                <span>
                  {t('booking.review.taxes')}
                </span>

                <span className="font-bold text-primary">

                  {formatMoney(
                    taxes,
                    flight.currency
                  )}

                </span>

              </div>

              {/* SEAT */}

              <div className="flex justify-between items-center">

                <span>
                  {t('booking.review.seat')}
                </span>

                <span className="font-bold text-primary">

                  {addOns.seat
                    ? formatMoney(
                        addOns.seatPrice || 0,
                        flight.currency
                      )
                    : t('common.none')}

                </span>

              </div>

              {/* BAGGAGE */}

              <div className="flex justify-between items-center">

                <span>
                  {t('booking.review.extraBaggage')}
                </span>

                <span className="font-bold text-primary">

                  {addOns.extraBaggageKg
                    ? formatMoney(
                        addOns.baggagePrice || 0,
                        flight.currency
                      )
                    : t('common.none')}

                </span>

              </div>

              {/* MEAL */}

              <div className="flex justify-between items-center pb-4 border-b border-theme-border">

                <span>
                  {t('booking.review.meal')}
                </span>

                <span className="font-bold text-primary">

                  {addOns.meal &&
                  addOns.meal !== 'NONE'
                    ? formatMoney(
                        addOns.mealPrice || 0,
                        flight.currency
                      )
                    : t('common.none')}

                </span>

              </div>

              {/* TOTAL */}

              <div className="flex justify-between items-center pt-4 gap-4">

                <span className="font-black text-lg text-primary">
                  {t('booking.review.totalAmount')}
                </span>

                <span className="text-2xl font-black text-accent whitespace-nowrap">

                  {formatMoney(
                    displayedTotal,
                    flight.currency
                  )}

                </span>

              </div>

            </div>

            {/* TERMS */}

            <div className="mb-6 bg-brand-50 dark:bg-brand-900/20 p-3 rounded flex items-start gap-3 border border-brand-100 dark:border-brand-800/50">

              <input
                type="checkbox"
                id="terms"
                className="mt-0.5 h-4 w-4 rounded border-theme-border accent-brand-600 focus:ring-brand-500"
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked);
                  setBookingError('');
                }}
              />

              <label
                htmlFor="terms"
                className="text-xs font-medium text-brand-800 dark:text-brand-300 leading-relaxed cursor-pointer"
              >
                {t('booking.review.terms')}
              </label>

            </div>

            {/* CONFIRM / RETRY */}

            <Button
              fullWidth
              size="lg"
              className="text-base font-bold shadow-sm"
              onClick={handleConfirmBooking}
              isLoading={bookingLoading}
              disabled={!agreed}
            >
              {hasPendingRetry
                ? (flight?.source === 'Live' ? t('booking.review.retryLive') : t('booking.review.retryDemo'))
                : (flight?.source === 'Live' ? t('booking.review.confirmLive') : t('booking.review.confirmDemo'))}
            </Button>

            {/* PAYMENT SANDBOX DISCLOSURE */}

            <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-medium text-muted text-center">

              <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />

              <span>
                Review itinerary, fare rules, and total payable amount before proceeding.
              </span>

            </div>

          </Card>

        </div>

      </div>

      <DemoCheckoutModal
        isOpen={checkoutOpen}
        amount={displayedTotal}
        currency={flight.currency || 'INR'}
        bookingType="FLIGHT"
        summaryTitle={`${flight.departureAirport} → ${flight.arrivalAirport}`}
        summarySubtitle={`${flight.airline} ${flight.flightNumber} · ${passengerCount} Passenger${passengerCount > 1 ? 's' : ''}`}
        airlineMeta={{
          airlineLogoUrl: flight.airlineLogoUrl,
          airlineCode: flight.airlineCode,
          airlineName: flight.airline,
          flightNumber: flight.flightNumber,
        }}
        priceBreakdown={[
          { label: `Base Fare (${passengerCount}x · ${selectedFare?.name || 'Saver'})`, amount: totalBaseFare },
          { label: 'Taxes & Regulatory Fees', amount: taxes },
          ...(Number(addOns.seatPrice || 0) > 0
            ? [{ label: `Seat Selection (${addOns.seat || 'Selected'})`, amount: Number(addOns.seatPrice) }]
            : []),
          ...(Number(addOns.baggagePrice || 0) > 0
            ? [{ label: `Extra Baggage (+${addOns.extraBaggageKg || 0} kg)`, amount: Number(addOns.baggagePrice) }]
            : []),
          ...(Number(addOns.mealPrice || 0) > 0
            ? [{ label: 'In-flight Meal', amount: Number(addOns.mealPrice) }]
            : []),
        ]}
        onConfirmPayment={(paymentMeta) => executeFlightBookingAndPay(paymentMeta)}
        onReconcilePayment={checkBookingPaymentStatus}
        onComplete={handleCheckoutComplete}
        onCancel={() => {
          setCheckoutOpen(false);
          setBookingError(t('booking.review.cancelledMsg'));
        }}
      />

    </div>
  );
}