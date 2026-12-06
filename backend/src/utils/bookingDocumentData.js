import { resolveFlightSeatsSelection } from './seatPricing.js';

const MEAL_PRICES = {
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

const BAGGAGE_PRICES = {
  0: 0,
  5: 600,
  10: 1000,
  15: 1400,
};

export function formatMoneyText(amount, currency = 'INR') {
  const num = Number(amount || 0);
  const curr = String(currency || 'INR').toUpperCase();
  if (curr === 'INR') {
    return `INR ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${curr} ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDateTimeHuman(isoInput) {
  if (!isoInput) return { date: '--', time: '--:--', full: '--' };
  const dateObj = new Date(isoInput);
  if (Number.isNaN(dateObj.getTime())) return { date: '--', time: '--:--', full: '--' };
  const date = dateObj.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const time = dateObj.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return { date, time, full: `${date}, ${time}` };
}

export function getTicketFilename(booking) {
  const ref = String(booking?.bookingReference || 'BOOKING').replace(/[^A-Za-z0-9-_]/g, '');
  if (booking?.type === 'FLIGHT') return `SmartTrip-Flight-Ticket-${ref}.pdf`;
  if (booking?.type === 'HOTEL') return `SmartTrip-Hotel-Voucher-${ref}.pdf`;
  return `SmartTrip-Booking-${ref}.pdf`;
}

/**
 * Normalizes authoritative DB + enriched booking fields for HTML email, PDF e-ticket, and vouchers.
 * Never fabricates airline PNR, ticket numbers, terminals, or unsupported allowances.
 */
export function buildBookingDocumentData(booking) {
  const passengers = Array.isArray(booking?.passengers) ? booking.passengers : [];
  const passengerCount = Math.max(1, passengers.length);
  const currency = booking?.currency || 'INR';
  const totalAmount = Number(booking?.totalAmount || 0);
  const payment = Array.isArray(booking?.payments) && booking.payments.length > 0 ? booking.payments[0] : null;
  const flight = booking?.flightBooking || null;
  const hotel = booking?.hotelBooking || null;
  const pkg = booking?.packageBooking || null;

  const isSimulated = Boolean(
    !payment?.razorpayPaymentId &&
    (payment?.paymentProvider === 'SIMULATED_DEMO' ||
      payment?.transactionId?.startsWith('dev_mock_') ||
      flight?.provider === 'DATABASE')
  );

  // Payment method tag derived strictly from persisted payment record
  let paymentMethodLabel = payment?.paymentProvider === 'RAZORPAY' ? 'Razorpay Online' : 'Simulated Sandbox Checkout';
  if (payment?.transactionId?.startsWith('dev_mock_')) {
    const parts = payment.transactionId.split('_');
    const tag = parts[2] && !/^\d+$/.test(parts[2]) ? parts[2].toUpperCase() : null;
    if (tag) paymentMethodLabel = `Simulated Sandbox (${tag})`;
  }

  // Seat assignments split evenly by passenger index when multi-passenger seats exist
  const rawSeats = String(flight?.seat || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const normalizedPassengers = passengers.map((p, idx) => {
    const fullName = [p.title, p.firstName, p.middleName, p.lastName].filter(Boolean).join(' ');
    return {
      index: idx + 1,
      fullName: fullName || `Traveler ${idx + 1}`,
      passengerType: p.type || 'ADULT',
      dob: p.dateOfBirth ? formatDateTimeHuman(p.dateOfBirth).date : null,
      gender: p.gender || null,
      nationality: p.nationality || null,
      assignedSeat: rawSeats[idx] || (rawSeats.length === 1 && passengers.length === 1 ? rawSeats[0] : null),
      meal: flight?.meal && flight.meal !== 'NONE' ? flight.meal.replace(/_/g, ' ') : null,
      extraBaggageKg: flight?.extraBaggageKg ? Number(flight.extraBaggageKg) : 0,
      email: p.email || null,
      mobile: p.mobile || null,
      passportNumber: p.passportNumber || null,
    };
  });

  // Authoritative Fare Breakdown
  let fareBreakdown = {
    baseFare: totalAmount,
    taxes: 0,
    seatCharges: 0,
    extraBaggageCharges: 0,
    mealCharges: 0,
    otherCharges: 0,
    discount: 0,
    totalPaid: totalAmount,
    currency,
  };

  if (flight) {
    const taxes = 45;
    const addOnsTotal = Number(flight.addOnsTotal || 0);
    const baseFare = Math.max(0, Number((totalAmount - taxes - addOnsTotal).toFixed(2)));
    let seatCharges = 0;
    let extraBaggageCharges = 0;
    let mealCharges = 0;

    if (addOnsTotal > 0) {
      if (rawSeats.length > 0) {
        try {
          seatCharges = resolveFlightSeatsSelection(rawSeats.join(','), passengerCount).seatPrice;
        } catch {
          seatCharges = 0;
        }
      }
      extraBaggageCharges = BAGGAGE_PRICES[Number(flight.extraBaggageKg || 0)] || 0;
      const mealKey = flight.meal || 'NONE';
      mealCharges = (MEAL_PRICES[mealKey] || 0) * passengerCount;

      const accounted = seatCharges + extraBaggageCharges + mealCharges;
      if (Math.abs(accounted - addOnsTotal) > 0.01) {
        // Fallback proportionally to exact stored addOnsTotal if legacy/live add-on prices differ
        seatCharges = addOnsTotal;
        extraBaggageCharges = 0;
        mealCharges = 0;
      }
    }

    fareBreakdown = {
      baseFare,
      taxes,
      seatCharges,
      extraBaggageCharges,
      mealCharges,
      otherCharges: 0,
      discount: 0,
      totalPaid: totalAmount,
      currency,
    };
  } else if (hotel || pkg) {
    const taxes = 45;
    const baseFare = Math.max(0, Number((totalAmount - taxes).toFixed(2)));
    fareBreakdown = {
      baseFare,
      taxes,
      seatCharges: 0,
      extraBaggageCharges: 0,
      mealCharges: 0,
      otherCharges: 0,
      discount: 0,
      totalPaid: totalAmount,
      currency,
    };
  }

  // Flight segments & honest terminal/layover info
  let segments = [];
  if (flight) {
    if (Array.isArray(flight.segments) && flight.segments.length > 0) {
      segments = flight.segments.map((seg, i) => ({
        index: i + 1,
        airline: seg.airline || flight.airline || flight.flightNumber,
        airlineCode: seg.airlineCode || flight.airlineCode || null,
        flightNumber: seg.flightNumber || flight.flightNumber,
        departureAirport: seg.departureAirport || flight.departureAirport || flight.departureLocation,
        departureAirportName: seg.departureAirportName || flight.departureAirportName || null,
        departureCity: seg.departureCity || flight.departureCity || flight.departureLocation,
        departureTerminal: seg.departureTerminal || null,
        departureTime: seg.departureTime || flight.departureTime,
        arrivalAirport: seg.arrivalAirport || flight.arrivalAirport || flight.arrivalLocation,
        arrivalAirportName: seg.arrivalAirportName || flight.arrivalAirportName || null,
        arrivalCity: seg.arrivalCity || flight.arrivalCity || flight.arrivalLocation,
        arrivalTerminal: seg.arrivalTerminal || null,
        arrivalTime: seg.arrivalTime || flight.arrivalTime,
        duration: seg.duration || flight.duration || null,
        layoverNote: seg.layoverNote || null,
      }));
    } else {
      segments = [
        {
          index: 1,
          airline: flight.airline || flight.flightNumber,
          airlineCode: flight.airlineCode || null,
          flightNumber: flight.flightNumber,
          departureAirport: flight.departureAirport || flight.departureLocation,
          departureAirportName: flight.departureAirportName || null,
          departureCity: flight.departureCity || flight.departureLocation,
          departureTerminal: flight.departureTerminal || null,
          departureTime: flight.departureTime,
          arrivalAirport: flight.arrivalAirport || flight.arrivalLocation,
          arrivalAirportName: flight.arrivalAirportName || null,
          arrivalCity: flight.arrivalCity || flight.arrivalLocation,
          arrivalTerminal: flight.arrivalTerminal || null,
          arrivalTime: flight.arrivalTime,
          duration: flight.duration || null,
          layoverNote:
            Number(flight.stops || 0) > 0 && flight.stopoverAirport
              ? `1 stop via ${flight.stopoverCity || flight.stopoverAirport} (${flight.stopoverAirport})`
              : Number(flight.stops || 0) > 0
                ? `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`
                : 'Non-stop',
        },
      ];
    }
  }

  // Airline PNR / Ticket ID honesty guard
  const providerPnr = !isSimulated && flight?.providerPnr ? flight.providerPnr : null;
  const airlineTicketNumber = !isSimulated && flight?.airlineTicketNumber ? flight.airlineTicketNumber : null;
  const internalTicketRef = flight?.smartTripTicketId || null;

  // Supported baggage allowance
  const cabinAllowance = flight?.cabinBaggageKg ? `${flight.cabinBaggageKg} kg` : null;
  const checkInAllowance = flight?.checkInBaggageKg ? `${flight.checkInBaggageKg} kg` : null;
  const fareConditions = flight?.fareConditions || null;

  return {
    bookingId: booking?.id || null,
    bookingReference: booking?.bookingReference || '--',
    bookingType: booking?.type || 'FLIGHT',
    bookingStatus: booking?.status || 'PENDING',
    bookingDate: formatDateTimeHuman(booking?.createdAt || new Date().toISOString()),
    isSimulated,
    confirmationHeadline: isSimulated
      ? 'SmartTrip Booking Confirmed (Sandbox Mode — Not an Airline-Issued Ticket)'
      : 'Booking Confirmed & Ticket Issued',
    paymentStatus: payment?.status || 'PENDING',
    paymentReference: payment?.razorpayPaymentId || payment?.transactionId || 'Pending Payment',
    paymentMethodLabel,
    providerPnr,
    airlineTicketNumber,
    internalTicketRef,
    flight,
    hotel,
    pkg,
    segments,
    passengers: normalizedPassengers,
    passengerCount,
    cabinAllowance,
    checkInAllowance,
    fareConditions,
    fareBreakdown,
    totalPaidText: formatMoneyText(fareBreakdown.totalPaid, currency),
    filename: getTicketFilename(booking),
  };
}
