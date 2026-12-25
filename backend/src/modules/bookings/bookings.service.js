import prisma from '../../config/prisma.js';
import { createNotification } from '../notifications/notifications.service.js';
import { flightService } from '../flights/flights.service.js';
import { hotelService } from '../hotels/hotels.service.js';
import { paymentService } from '../payments/payments.service.js';
import { isDateOnly, validateFlightPassengers, validateHotelGuests } from '../../utils/requestValidation.js';
import { packageService } from '../packages/packages.service.js';
import { resolveFlightAddOnPricing } from '../../utils/seatPricing.js';
import { buildFlightSeatKey } from '../../utils/flightSeatKey.js';
import { CARRIER_CATALOG } from '../flights/data/curatedFlightCatalog.js';

const defaultPaymentProvider = () => (
  process.env.RAZORPAY_KEY_ID &&
  process.env.RAZORPAY_KEY_SECRET &&
  !(process.env.NODE_ENV !== 'production' && process.env.PAYMENT_DEV_BYPASS_ENABLED === 'true')
    ? 'RAZORPAY'
    : 'SIMULATED_DEMO'
);

const parseKg = (val, fallback) => {
  const m = String(val || '').match(/(\d+)/);
  return m ? Number(m[1]) : fallback;
};

const resolveBookedFareConditions = (flight, fareClass, isFullService = false) => {
  const tierKey = String(fareClass || '').trim().toLowerCase();
  const matchedOption = Array.isArray(flight?.fareOptions)
    ? flight.fareOptions.find((f) => String(f.id || '').toLowerCase() === tierKey || String(f.name || '').toLowerCase() === tierKey)
    : null;

  if (matchedOption) {
    const cabinKg = parseKg(matchedOption.cabinBaggage, flight?.cabinBaggageKg ?? 7);
    const checkInKg = parseKg(matchedOption.checkInBaggage, flight?.checkInBaggageKg ?? 15);
    const cancellationFee = matchedOption.cancellationFee || flight?.fareConditions?.cancellationFee || 'Check rules';
    const dateChangeFee = matchedOption.dateChangeFee || flight?.fareConditions?.dateChangeFee || 'Check rules';
    const refundable = !/non[-\s]?refundable/i.test(String(cancellationFee));
    return {
      cabinBaggageKg: cabinKg,
      checkInBaggageKg: checkInKg,
      baggage: `${cabinKg}kg Cabin, ${checkInKg}kg Check-in`,
      fareConditions: {
        refundable,
        cancellationFee,
        dateChangeFee,
        baggageIncluded: `${cabinKg}kg Cabin, ${checkInKg}kg Check-in`,
        seatSelection: matchedOption.seatSelection || null,
        meal: matchedOption.meal || null,
      },
    };
  }

  const baseCheckIn = flight?.checkInBaggageKg ?? 15;
  const baseCabin = flight?.cabinBaggageKg ?? 7;
  if (tierKey === 'flex') {
    const flexCheckIn = Math.max(25, baseCheckIn);
    return {
      cabinBaggageKg: baseCabin,
      checkInBaggageKg: flexCheckIn,
      baggage: `${baseCabin}kg Cabin, ${flexCheckIn}kg Check-in`,
      fareConditions: {
        refundable: true,
        cancellationFee: 'Free',
        dateChangeFee: 'Free',
        baggageIncluded: `${baseCabin}kg Cabin, ${flexCheckIn}kg Check-in`,
        seatSelection: 'Free standard seat option',
        meal: 'Complimentary snack/meal',
      },
    };
  }
  if (tierKey === 'standard') {
    return {
      cabinBaggageKg: baseCabin,
      checkInBaggageKg: baseCheckIn,
      baggage: `${baseCabin}kg Cabin, ${baseCheckIn}kg Check-in`,
      fareConditions: {
        refundable: true,
        cancellationFee: '₹2,500',
        dateChangeFee: '₹1,500',
        baggageIncluded: `${baseCabin}kg Cabin, ${baseCheckIn}kg Check-in`,
      },
    };
  }
  if (tierKey === 'saver') {
    const cancelFee = isFullService ? '₹2,500' : 'Non-refundable';
    return {
      cabinBaggageKg: baseCabin,
      checkInBaggageKg: baseCheckIn,
      baggage: `${baseCabin}kg Cabin, ${baseCheckIn}kg Check-in`,
      fareConditions: {
        refundable: isFullService,
        cancellationFee: cancelFee,
        dateChangeFee: '₹3,000',
        baggageIncluded: `${baseCabin}kg Cabin, ${baseCheckIn}kg Check-in`,
      },
    };
  }

  return {
    cabinBaggageKg: flight?.cabinBaggageKg ?? null,
    checkInBaggageKg: flight?.checkInBaggageKg ?? null,
    baggage: flight?.baggage || null,
    fareConditions: flight?.fareConditions || null,
  };
};

/** Generates a random alphanumeric booking reference */
const genRef = (prefix = 'ST') =>
  `${prefix}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

const addCancellationCurrency = (booking) => {
  if (!booking?.cancellations) return booking;
  return {
    ...booking,
    cancellations: booking.cancellations.map((cancellation) => ({
      ...cancellation,
      currency: booking.currency,
    })),
  };
};

const bookingLock = async (tx, bookingId) => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`smarttrip:booking:${bookingId}`}, 0))`;
};

export const enrichBookingDetails = async (booking) => {
  if (!booking) return booking;

  const enriched = addCancellationCurrency({ ...booking });
  if (booking.flightBooking?.externalBookingId) {
    try {
      let flight = null;
      if (booking.flightBooking.externalBookingId.startsWith('db_') && !booking.flightBooking.externalBookingId.startsWith('db_sched_')) {
        const offer = await prisma.flightOffer.findUnique({
          where: { id: booking.flightBooking.externalBookingId.replace('db_', '') },
          include: { airline: true },
        });
        const airports = offer ? await prisma.airport.findMany({
          where: { iataCode: { in: [offer.departureIata, offer.arrivalIata] } },
          select: { iataCode: true, name: true, city: true, countryCode: true },
        }) : [];
        const airportsByCode = new Map(airports.map((airport) => [airport.iataCode, airport]));
        const isVistaraLegacy = offer?.airline?.iataCode === 'UK';
        flight = offer && {
          airline: isVistaraLegacy ? 'Air India' : offer.airline.name,
          airlineCode: isVistaraLegacy ? 'AI' : offer.airline.iataCode,
          airlineIcaoCode: isVistaraLegacy ? 'AIC' : offer.airline.icaoCode,
          airlineLogoUrl: isVistaraLegacy ? '/images/airlines/AI.png' : offer.airline.logoUrl,
          departureAirport: offer.departureIata,
          departureAirportName: airportsByCode.get(offer.departureIata)?.name || null,
          arrivalAirport: offer.arrivalIata,
          arrivalAirportName: airportsByCode.get(offer.arrivalIata)?.name || null,
          departureCity: airportsByCode.get(offer.departureIata)?.city || offer.departureIata,
          arrivalCity: airportsByCode.get(offer.arrivalIata)?.city || offer.arrivalIata,
          departureCountryCode: airportsByCode.get(offer.departureIata)?.countryCode,
          arrivalCountryCode: airportsByCode.get(offer.arrivalIata)?.countryCode,
          cabinClass: offer.cabinClass || booking.flightBooking.fareClass || 'ECONOMY',
          cabinBaggageKg: offer.cabinBaggageKg ?? 7,
          checkInBaggageKg: offer.checkInBaggageKg ?? 15,
          baggage: offer.baggageAllowance || `${offer.cabinBaggageKg ?? 7}kg Cabin, ${offer.checkInBaggageKg ?? 15}kg Check-in`,
          currency: booking.currency,
          stops: offer.stops,
        };
      } else {
        try {
          flight = await flightService.getFlightDetails(booking.flightBooking.externalBookingId);
        } catch (offerError) {
          console.warn('[Booking Flight Details] Provider offer unavailable or expired; reconstructing from stored booking and master data:', offerError.message);
        }
      }

      // Fetch airport master data for departure, arrival, and any stopover airport
      const depIata = flight?.departureAirport || booking.flightBooking.departureLocation;
      const arrIata = flight?.arrivalAirport || booking.flightBooking.arrivalLocation;
      const stopIata = flight?.stopoverAirport || null;
      const airportRecords = await prisma.airport.findMany({
        where: { iataCode: { in: [depIata, arrIata, stopIata].filter(Boolean) } },
        select: { iataCode: true, city: true, countryCode: true, name: true }
      });
      const airportsMap = new Map(airportRecords.map(a => [a.iataCode, a]));

      // Infer airline from flight number prefix if flight metadata is not available
      const rawPrefix = booking.flightBooking.flightNumber?.match(/^[A-Za-z0-9]{2}/)?.[0]?.toUpperCase() || null;
      const carrierPrefix = rawPrefix === 'UK' ? 'AI' : rawPrefix;
      const airlineRecord = carrierPrefix ? await prisma.airline.findUnique({ where: { iataCode: carrierPrefix } }) : null;
      const catalogCarrier = carrierPrefix ? CARRIER_CATALOG[carrierPrefix] : null;
      const resolvedLogoUrl = flight?.airlineLogoUrl
        || airlineRecord?.logoUrl
        || (carrierPrefix === 'IX'
          ? '/images/airlines/IX.svg'
          : ['AI', '6E', 'SG', 'QP', 'EK', 'BA', 'SQ', 'QR', 'LH'].includes(carrierPrefix)
            ? `/images/airlines/${carrierPrefix}.png`
            : null);

      const resolvedRules = resolveBookedFareConditions(
        flight,
        booking.flightBooking.fareClass,
        ['AI', 'EK', 'SQ', 'BA', 'LH', 'QR', 'AF', 'TG'].includes(flight?.airlineCode || carrierPrefix)
      );

      enriched.flightBooking = {
        ...booking.flightBooking,
        airline: flight?.airline || airlineRecord?.name || catalogCarrier?.name || booking.flightBooking.flightNumber,
        airlineCode: flight?.airlineCode || carrierPrefix || null,
        airlineIcaoCode: flight?.airlineIcaoCode || airlineRecord?.icaoCode || catalogCarrier?.icao || null,
        airlineLogoUrl: resolvedLogoUrl,
        departureAirport: depIata,
        departureAirportName: flight?.departureAirportName || airportsMap.get(depIata)?.name || null,
        arrivalAirport: arrIata,
        arrivalAirportName: flight?.arrivalAirportName || airportsMap.get(arrIata)?.name || null,
        departureCity: flight?.departureCity || airportsMap.get(depIata)?.city || depIata,
        arrivalCity: flight?.arrivalCity || airportsMap.get(arrIata)?.city || arrIata,
        departureCountryCode: flight?.departureCountryCode || airportsMap.get(depIata)?.countryCode || null,
        arrivalCountryCode: flight?.arrivalCountryCode || airportsMap.get(arrIata)?.countryCode || null,
        departureTerminal: flight?.departureTerminal || null,
        arrivalTerminal: flight?.arrivalTerminal || null,
        stopoverAirport: stopIata,
        stopoverAirportName: flight?.stopoverAirportName || (stopIata ? (airportsMap.get(stopIata)?.name || null) : null),
        stopoverCity: flight?.stopoverCity || (stopIata ? (airportsMap.get(stopIata)?.city || stopIata) : null),
        layoverDuration: flight?.layoverDuration || null,
        layoverNote: flight?.layoverNote || null,
        cabinClass: flight?.cabinClass || booking.flightBooking.fareClass || 'ECONOMY',
        cabinBaggageKg: resolvedRules.cabinBaggageKg,
        checkInBaggageKg: resolvedRules.checkInBaggageKg,
        baggage: resolvedRules.baggage,
        fareConditions: resolvedRules.fareConditions,
        segments: Array.isArray(flight?.segments) ? flight.segments : null,
        providerPnr: booking.flightBooking.provider !== 'DATABASE' ? (flight?.providerPnr || null) : null,
        airlineTicketNumber: booking.flightBooking.provider !== 'DATABASE' ? (flight?.airlineTicketNumber || null) : null,
        duration: flight?.duration || null,
        currency: booking.currency,
        stops: flight?.stops ?? 0,
      };
    } catch (error) {
      console.warn('[Booking Flight Details] Unable to enrich booking:', error.message);
    }
  }

  if (booking.hotelBooking?.provider === 'DATABASE' && booking.hotelBooking.externalBookingId?.startsWith('db_room_')) {
    try {
      const room = await prisma.room.findUnique({
        where: { id: booking.hotelBooking.externalBookingId.replace('db_room_', '') },
        include: { hotel: { select: { city: true } } },
      });
      if (room?.hotel?.city) enriched.hotelBooking = { ...booking.hotelBooking, hotelCity: room.hotel.city };
    } catch (error) {
      console.warn('[Booking Hotel Details] Unable to enrich booking:', error.message);
    }
  }

  return enriched;
};

export const bookingService = {
  // ── Flight Booking ─────────────────────────────────────────────────────────

  /**
   * Create a flight booking.
   * Pricing is 100% server-authoritative — client provides only flightId + passengerData.
   */
  async createFlightBooking(userId, flightId, fareId, passengerData, addOns = {}) {
    if (!flightId) throw new Error('flightId is required');
    if (!fareId) throw new Error('fareId is required');
    if (!Array.isArray(passengerData) || passengerData.length === 0)
      throw new Error('passengerData must be a non-empty array');

    // 1. Fetch authoritative flight data from provider
    const flight = await flightService.getFlightDetails(flightId);
    if (!flight) throw new Error('Flight not found');

    if (typeof flight.availableSeats === 'number' && flight.availableSeats < passengerData.length) {
      const err = new Error('Insufficient seat availability for the selected flight.');
      err.statusCode = 409;
      throw err;
    }

    if (flight.expiresAt && new Date(flight.expiresAt) <= new Date()) {
      const err = new Error('This flight offer has expired. Please search again to get current availability and pricing.');
      err.statusCode = 410;
      throw err;
    }

    const airports = await Promise.all([
      prisma.airport.findUnique({ where: { iataCode: flight.departureAirport }, select: { countryCode: true } }),
      prisma.airport.findUnique({ where: { iataCode: flight.arrivalAirport }, select: { countryCode: true } }),
    ]);
    const international = airports[0]?.countryCode && airports[1]?.countryCode
      ? airports[0].countryCode !== airports[1].countryCode
      : false;
    validateFlightPassengers(passengerData, { international });

    // 2. Resolve authoritative fare tier & server-side pricing (never trust client price)
    const normalizedFareId = String(fareId).trim().toLowerCase();
    const fare = flight.fareOptions?.find(
      (f) => String(f.id || '').toLowerCase() === normalizedFareId || String(f.name || '').toLowerCase() === normalizedFareId
    );
    if (!fare) {
      const availableFares = (flight.fareOptions || []).map(f => f.name || f.id).join(', ');
      throw new Error(`Selected fare "${fareId}" is not available for this flight. Available fare(s): ${availableFares || 'None'}.`);
    }

    const {
      seat,
      seats: selectedSeats,
      extraBaggageKg,
      meal,
      addOnsTotal,
    } = resolveFlightAddOnPricing({
      fareId: fare.id,
      seat: addOns.seat,
      extraBaggageKg: addOns.extraBaggageKg,
      meal: addOns.meal,
      passengerCount: passengerData.length,
    });

    const flightKey = buildFlightSeatKey({ ...flight, flightId });

    const basePrice = fare.price;
    const BASE_TAX = 45; // fixed tax per booking
    const totalAmount = parseFloat((basePrice * passengerData.length + BASE_TAX + addOnsTotal).toFixed(2));
    const currency = flight.currency || 'USD';
    const bookingReference = genRef('ST-FLT');
    const isDuffel = flightId.startsWith('duffel');
    const isTravelport = flightId.startsWith('tp_');
    const isCuratedSchedule = flightId.startsWith('db_sched_');

    // 3. Atomic transaction: decrement DB inventory (if persistent offer) + Booking + FlightBooking + Passengers + Payment
    const booking = await prisma.$transaction(async (tx) => {
      if (flightId.startsWith('db_') && !isCuratedSchedule) {
        const offerId = flightId.replace('db_', '');
        const decremented = await tx.flightOffer.updateMany({
          where: {
            id: offerId,
            active: true,
            availableSeats: { gte: passengerData.length },
          },
          data: {
            availableSeats: { decrement: passengerData.length },
          },
        });
        if (decremented.count !== 1) {
          const err = new Error('Selected flight no longer has enough available seats.');
          err.statusCode = 409;
          throw err;
        }
      }

      const newBooking = await tx.booking.create({
        data: {
          userId,
          bookingReference,
          type: 'FLIGHT',
          status: 'PENDING',
          totalAmount,
          currency,
        },
      });

      const createdFlightBooking = await tx.flightBooking.create({
        data: {
          bookingId:         newBooking.id,
          provider:          isDuffel ? 'DUFFEL' : isTravelport ? 'TRAVELPORT' : 'DATABASE',
          externalBookingId: flightId,
          flightOfferId:     (flightId.startsWith('db_') && !isCuratedSchedule) ? flightId.replace('db_', '') : null,
          fareClass:         fare.id,
          flightNumber:      flight.flightNumber,
          departureLocation: flight.departureAirport,
          arrivalLocation:   flight.arrivalAirport,
          departureTime:     new Date(flight.departureTime),
          arrivalTime:       new Date(flight.arrivalTime),
          seat,
          extraBaggageKg: extraBaggageKg || null,
          meal: meal === 'NONE' ? null : meal,
          addOnsTotal,
          smartTripTicketId: (isDuffel || isTravelport) ? null : `ST-DEMO-TKT-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
        },
      });

      if (selectedSeats.length > 0) {
        const existingReservations = await tx.flightSeatReservation.findMany({
          where: {
            flightKey,
            seatCode: { in: selectedSeats },
          },
          select: { seatCode: true },
        });
        if (existingReservations.length > 0) {
          const conflictErr = new Error('This seat has already been booked. Please select another seat.');
          conflictErr.statusCode = 409;
          throw conflictErr;
        }

        try {
          await tx.flightSeatReservation.createMany({
            data: selectedSeats.map((seatCode) => ({
              flightKey,
              seatCode,
              bookingId: newBooking.id,
              flightBookingId: createdFlightBooking.id,
            })),
          });
        } catch (seatErr) {
          if (seatErr?.code === 'P2002') {
            const conflictErr = new Error('This seat has already been booked. Please select another seat.');
            conflictErr.statusCode = 409;
            throw conflictErr;
          }
          throw seatErr;
        }
      }

      await tx.passenger.createMany({
        data: passengerData.map((p) => ({
          bookingId:      newBooking.id,
          title:          p.title?.trim() || null,
          firstName:      p.firstName.trim(),
          middleName:     p.middleName?.trim() || null,
          lastName:       p.lastName.trim(),
          dateOfBirth:    new Date(p.dateOfBirth),
          gender:         p.gender.trim(),
          nationality:    p.nationality.trim(),
          email:          p.email?.trim() || null,
          mobile:         p.mobile?.trim() || null,
          passportNumber: p.passportNumber?.trim() || null,
          passportExpiry: p.passportExpiry ? new Date(p.passportExpiry) : null,
          passportIssuingCountry: p.passportIssuingCountry?.trim() || null,
          frequentFlyerNumber: p.frequentFlyerNumber?.trim() || null,
        })),
      });

      // Create Payment record — status PENDING until gateway confirms
      await tx.payment.create({
        data: {
          bookingId:       newBooking.id,
          amount:          totalAmount,
          currency,
          status:          'PENDING',
          paymentProvider: defaultPaymentProvider(), // SIMULATED_DEMO in dev/demo mode; RAZORPAY when live keys exist
        },
      });

      return newBooking;
    });

    try {
      await createNotification({
        userId,
        type: 'BOOKING_CREATED',
        title: 'Booking Initiated',
        message: `Your flight to ${flight.arrivalAirport} booking is pending payment. Ref: ${bookingReference}`,
      });
    } catch (e) {
      console.error('[Notification Error]:', e.message);
    }

    return booking;
  },

  // ── Hotel Booking ──────────────────────────────────────────────────────────

  /**
   * Create a hotel booking.
   * Nights and total are calculated server-side. Room must belong to the hotel.
   */
  async createHotelBooking(userId, hotelId, roomId, checkIn, checkOut, guestData) {
    if (!hotelId)  throw new Error('hotelId is required');
    if (!roomId)   throw new Error('roomId is required');
    if (!isDateOnly(checkIn))  throw new Error('checkIn must use YYYY-MM-DD format');
    if (!isDateOnly(checkOut)) throw new Error('checkOut must use YYYY-MM-DD format');
    if (!Array.isArray(guestData) || guestData.length === 0)
      throw new Error('guestData must be a non-empty array');

    validateHotelGuests(guestData);

    // 1. Fetch authoritative hotel data
    const hotel = await hotelService.getHotelDetails(hotelId);
    if (!hotel) throw new Error('Hotel not found');

    // 2. Verify room belongs to this hotel
    const room = hotel.rooms?.find((r) => r.id === roomId);
    if (!room) throw new Error('Room not found or does not belong to the selected hotel');
    if (!Number.isFinite(room.price) || room.price < 0) throw new Error('Selected room price is invalid');

    // 3. Calculate nights server-side (never trust client)
    const checkInDate  = new Date(`${checkIn}T00:00:00.000Z`);
    const checkOutDate = new Date(`${checkOut}T00:00:00.000Z`);
    if (isNaN(checkInDate.getTime()))  throw new Error('checkIn date is invalid');
    if (isNaN(checkOutDate.getTime())) throw new Error('checkOut date is invalid');
    const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 3600 * 24));
    if (checkOut <= checkIn || nights <= 0) throw new Error('checkOut must be after checkIn');

    // 4. Authoritative total
    const BASE_TAX   = 45;
    const totalAmount = parseFloat((room.price * nights + BASE_TAX).toFixed(2));
    const currency    = room.currency || 'USD';
    const bookingReference = genRef('ST-HTL');

    // 5. Atomic transaction
    const booking = await prisma.$transaction(async (tx) => {
      const newBooking = await tx.booking.create({
        data: {
          userId,
          bookingReference,
          type: 'HOTEL',
          status: 'PENDING',
          totalAmount,
          currency,
        },
      });

      await tx.hotelBooking.create({
        data: {
          bookingId:         newBooking.id,
          provider:          hotelId.startsWith('booking_') ? 'BOOKINGCOM' : 'DATABASE',
          externalBookingId: roomId,
          hotelName:         hotel.name,
          roomType:          room.name,
          checkIn:           checkInDate,
          checkOut:          checkOutDate,
          guests:            guestData.length,
          specialRequest:    guestData[0].specialRequest?.trim() || null,
          hotelImageUrl:      hotel.images?.[0] || null,
          roomAmenities:      room.amenities || [],
          mealPlan:           room.mealPlan || null,
          cancellationPolicy: room.cancellation || null,
          roomId:             !hotelId.startsWith('booking_') ? roomId.replace('db_room_', '') : null,
          hotelId:            !hotelId.startsWith('booking_') ? hotelId.replace('db_', '') : null,
        },
      });

      await tx.passenger.createMany({
        data: guestData.map((g) => ({
          title:          g.title.trim(),
          bookingId:      newBooking.id,
          firstName:      g.firstName.trim(),
          middleName:     g.middleName?.trim() || null,
          lastName:       g.lastName.trim(),
          dateOfBirth:    g.dateOfBirth ? new Date(g.dateOfBirth) : null,
          gender:         g.gender?.trim() || 'Unknown',
          nationality:    g.nationality.trim(),
          email:          g.email.trim(),
          mobile:         g.mobile.trim(),
          passportNumber: g.passportNumber?.trim() || null,
        })),
      });

      // Create Payment record — PENDING until gateway confirms
      await tx.payment.create({
        data: {
          bookingId:       newBooking.id,
          amount:          totalAmount,
          currency,
          status:          'PENDING',
          paymentProvider: defaultPaymentProvider(),
        },
      });

      return newBooking;
    });

    try {
      await createNotification({
        userId,
        type: 'BOOKING_CREATED',
        title: 'Hotel Booking Initiated',
        message: `Your stay at ${hotel.name} is pending payment. Ref: ${bookingReference}`,
      });
    } catch (e) {
      console.error('[Notification Error]:', e.message);
    }

    return booking;
  },

  // ── Package Booking ────────────────────────────────────────────────────────

  async createPackageBooking(userId, packageId, travelDate, guestData) {
    if (!packageId) throw new Error('packageId is required');
    if (!isDateOnly(travelDate)) throw new Error('travelDate must use YYYY-MM-DD format');
    if (!Array.isArray(guestData) || guestData.length === 0)
      throw new Error('guestData must be a non-empty array');

    validateHotelGuests(guestData);

    const holidayPackage = await prisma.holidayPackage.findUnique({
      where: { id: packageId },
    });
    if (!holidayPackage || !holidayPackage.active) {
      throw new Error('Package not found or unavailable');
    }

    const parsedTravelDate = new Date(`${travelDate}T00:00:00.000Z`);
    if (isNaN(parsedTravelDate.getTime())) throw new Error('travelDate is invalid');

    const BASE_TAX = 45;
    const totalAmount = parseFloat((Number(holidayPackage.priceINR) * guestData.length + BASE_TAX).toFixed(2));
    const currency = 'INR';
    const bookingReference = genRef('ST-PKG');

    const booking = await prisma.$transaction(async (tx) => {
      const newBooking = await tx.booking.create({
        data: {
          userId,
          bookingReference,
          type: 'PACKAGE',
          status: 'PENDING',
          totalAmount,
          currency,
        },
      });

      await tx.packageBooking.create({
        data: {
          bookingId: newBooking.id,
          packageId: holidayPackage.id,
          packageName: holidayPackage.name,
          destination: holidayPackage.destination,
          durationDays: holidayPackage.durationDays,
          travelDate: parsedTravelDate,
          travelers: guestData.length,
          packageImageUrl: holidayPackage.imageUrl,
        },
      });

      await tx.passenger.createMany({
        data: guestData.map((g) => ({
          title: g.title.trim(),
          bookingId: newBooking.id,
          firstName: g.firstName.trim(),
          middleName: g.middleName?.trim() || null,
          lastName: g.lastName.trim(),
          dateOfBirth: g.dateOfBirth ? new Date(g.dateOfBirth) : null,
          gender: g.gender?.trim() || 'Unknown',
          nationality: g.nationality.trim(),
          email: g.email.trim(),
          mobile: g.mobile.trim(),
          passportNumber: g.passportNumber?.trim() || null,
        })),
      });

      await tx.payment.create({
        data: {
          bookingId: newBooking.id,
          amount: totalAmount,
          currency,
          status: 'PENDING',
          paymentProvider: defaultPaymentProvider(),
        },
      });

      return newBooking;
    });

    try {
      await createNotification({
        userId,
        type: 'BOOKING_CREATED',
        title: 'Package Booking Initiated',
        message: `Your package ${holidayPackage.name} is pending payment. Ref: ${bookingReference}`,
      });
    } catch (e) {
      console.error('[Notification Error]:', e.message);
    }

    return booking;
  },

  // ── Booking Retrieval ──────────────────────────────────────────────────────

  /** Get all bookings for the authenticated user — includes payment status. */
  async getUserBookings(userId) {
    const bookings = await prisma.booking.findMany({
      where:   { userId },
      include: {
        flightBooking: true,
        hotelBooking:  true,
        packageBooking: true,
        passengers:    true,
        payments:      { select: { id: true, status: true, amount: true, currency: true, createdAt: true, refundStatus: true, razorpayRefundId: true } },
        cancellations: { select: { id: true, status: true, refundAmount: true, createdAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return Promise.all(bookings.map(enrichBookingDetails));
  },

  /** Get one booking — user-scoped. Returns full detail including payments. */
  async getBookingById(userId, bookingId) {
    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId },
      include: {
        flightBooking: true,
        hotelBooking:  true,
        packageBooking: true,
        passengers:    true,
        payments:      {
          select: {
            id: true, status: true, amount: true, currency: true,
            paymentProvider: true, transactionId: true, createdAt: true,
            refundStatus: true, razorpayRefundId: true,
          },
        },
        cancellations: { select: { id: true, status: true, reason: true, refundAmount: true, createdAt: true } },
      },
    });

    if (!booking) throw new Error('Booking not found or access denied');
    return enrichBookingDetails(booking);
  },

  /** Internal helper to hydrate full authoritative booking details for email/PDF generation. */
  async getEnrichedBookingBySystemId(bookingId) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        flightBooking: true,
        hotelBooking: true,
        packageBooking: true,
        passengers: true,
        payments: {
          select: {
            id: true, status: true, amount: true, currency: true,
            paymentProvider: true, transactionId: true, razorpayPaymentId: true,
            createdAt: true, refundStatus: true, razorpayRefundId: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        cancellations: { select: { id: true, status: true, reason: true, refundAmount: true, createdAt: true } },
      },
    });
    return booking ? enrichBookingDetails(booking) : null;
  },

  // ── Cancellation ───────────────────────────────────────────────────────────

  /**
   * Cancel a booking.
   * - Verifies ownership.
   * - Verifies booking is not already cancelled.
   * - Creates Cancellation record.
  * - If a COMPLETED Razorpay payment exists, requests a real gateway refund.
   * - All changes are atomic.
   */
  async cancelBooking(userId, bookingId, reason = 'User requested cancellation') {
    const cancellationStart = await prisma.$transaction(async (tx) => {
      await bookingLock(tx, bookingId);
      const booking = await tx.booking.findFirst({
        where: { id: bookingId, userId },
        include: { payments: true, cancellations: true, flightBooking: true, passengers: true },
      });
      if (!booking) throw new Error('Booking not found or access denied');
      if (booking.cancellations[0]) return { booking, created: false, payments: [] };
      if (booking.status === 'CANCELLED') throw new Error('Booking is already cancelled');

      const completedPayments = booking.payments.filter((payment) => payment.status === 'COMPLETED');
      const updated = await tx.booking.update({ where: { id: bookingId }, data: { status: 'CANCELLED' } });
      if (booking.type === 'FLIGHT') {
        await tx.flightSeatReservation.deleteMany({
          where: { bookingId },
        });
      }
      if (booking.type === 'FLIGHT' && booking.flightBooking?.flightOfferId) {
        const seatsToRestore = Math.max(1, booking.passengers?.length || 1);
        await tx.flightOffer.updateMany({
          where: { id: booking.flightBooking.flightOfferId },
          data: { availableSeats: { increment: seatsToRestore } },
        });
      }
      await tx.cancellation.create({
        data: {
          bookingId,
          reason,
          status: completedPayments.length === 0 ? 'PROCESSED' : 'REQUESTED',
          refundAmount: 0,
        },
      });

      const completedPaymentIds = completedPayments.map((payment) => payment.id);
      if (completedPaymentIds.length > 0) {
        await tx.payment.updateMany({ where: { id: { in: completedPaymentIds, }, status: 'COMPLETED' }, data: { refundStatus: 'PENDING', refundError: null } });
      }
      return { booking: updated, created: true, payments: completedPayments };
    });

    if (!cancellationStart.created) {
      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { flightBooking: true, hotelBooking: true, packageBooking: true, passengers: true, payments: true, cancellations: true },
      });
      return addCancellationCurrency(booking);
    }

    try {
      await createNotification({
        userId,
        type: 'BOOKING_CANCELLED',
        title: 'Booking Cancelled',
        message: `Your booking ${cancellationStart.booking.bookingReference} was cancelled.`,
        entityId: bookingId,
        actionUrl: `/bookings/${bookingId}`,
      });
    } catch (error) {
      console.error('[Notification Error]:', error.message);
    }

    for (const payment of cancellationStart.payments) {
      try {
        await paymentService.refundPayment(payment);
      } catch (error) {
        await prisma.payment.updateMany({ where: { id: payment.id, status: 'COMPLETED', refundStatus: { in: ['PENDING', 'PROCESSING'] } }, data: { refundStatus: 'FAILED', refundError: error.message } });
        console.error('[Payment Refund Error]:', error.message);
      }
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        flightBooking: true,
        hotelBooking: true,
        packageBooking: true,
        passengers: true,
        payments: true,
        cancellations: true,
      },
    });
    return addCancellationCurrency(booking);
  },
};
