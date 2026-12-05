import prisma from './src/config/prisma.js';
import { getLatestEmailFor } from './src/services/email.service.js';

const base = 'http://localhost:5000/api/v1';
const runId = Date.now().toString(36);
const password = `CancelSmoke1-${runId}!`;
const emails = [`cancel-smoke-a-${runId}@example.test`, `cancel-smoke-b-${runId}@example.test`];
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const dateFromToday = (daysAhead = 0) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  return date.toISOString().slice(0, 10);
};

async function request(path, options = {}, cookie = '') {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(`${base}${path}`, { ...options, headers });
  const text = await response.text();
  let body;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { response, body };
}

async function waitForOtp(email, afterIso) {
  for (let i = 0; i < 20; i++) {
    const rec = getLatestEmailFor(email);
    if (rec && (!afterIso || rec.sentAt >= afterIso)) {
      const m = rec.text?.match(/\b(\d{6})\b/);
      if (m) return m[1];
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Timed out waiting for OTP email for ${email}`);
}

async function registerLogin(email, name) {
  const regStart = new Date().toISOString();
  let result = await request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
  assert(result.response.status === 201, `register failed: ${JSON.stringify(result.body)}`);

  const regOtp = await waitForOtp(email, regStart);
  result = await request('/auth/otp/verify', { method: 'POST', body: JSON.stringify({ identifier: email, otp: regOtp, purpose: 'REGISTRATION' }) });
  assert(result.response.status === 200, `registration OTP verify failed: ${JSON.stringify(result.body)}`);

  const loginStart = new Date().toISOString();
  result = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  assert(result.response.status === 200, `login failed: ${JSON.stringify(result.body)}`);

  const loginOtp = result.body?.data?.testOtp || await waitForOtp(email, loginStart);
  result = await request('/auth/otp/verify', { method: 'POST', body: JSON.stringify({ identifier: email, otp: loginOtp, purpose: 'LOGIN' }) });
  assert(result.response.status === 200, `login OTP verify failed: ${JSON.stringify(result.body)}`);

  return (result.response.headers.getSetCookie?.() || []).map((value) => value.split(';')[0]).join('; ');
}

async function createFlightBooking(cookie, flightId, fareId) {
  const result = await request('/bookings', { method: 'POST', body: JSON.stringify({ flightId, fareId, passengerData: [{ firstName: 'Cancel', lastName: 'Tester', dateOfBirth: '1990-01-01', gender: 'OTHER', nationality: 'Indian' }] }) }, cookie);
  assert(result.response.status === 201, `flight booking failed: ${JSON.stringify(result.body)}`);
  return result.body.data.booking.id;
}

async function createHotelBooking(cookie) {
  const checkIn = dateFromToday(5);
  const checkOut = dateFromToday(7);
  const search = await request(`/hotels/search?destination=Paris&checkIn=${checkIn}&checkOut=${checkOut}`, {}, cookie);
  assert(search.response.status === 200, 'hotel search failed');
  let hotel = search.body.data.hotels?.[0];
  if (!hotel) {
    const databaseHotel = await prisma.hotel.findFirst({ where: { active: true }, include: { rooms: { where: { available: true }, take: 1 } } });
    hotel = databaseHotel && { id: `db_${databaseHotel.id}`, rooms: databaseHotel.rooms.map((room) => ({ id: `db_room_${room.id}` })) };
  }
  const room = hotel?.rooms?.[0];
  assert(room?.id, 'hotel search did not return a usable room');
  const result = await request('/bookings/hotel', { method: 'POST', body: JSON.stringify({ hotelId: hotel.id, roomId: room.id, checkIn, checkOut, guestData: [{ title: 'MR', firstName: 'Cancel', lastName: 'Guest', email: 'cancel@example.test', mobile: '+919876543210', nationality: 'Indian' }] }) }, cookie);
  assert(result.response.status === 201, `hotel booking failed: ${JSON.stringify(result.body)}`);
  return result.body.data.booking.id;
}

async function initiateAndCompleteMock(cookie, bookingId) {
  let result = await request('/payments/initiate', { method: 'POST', body: JSON.stringify({ bookingId }) }, cookie);
  assert(result.response.status === 200, `payment initiation failed: ${JSON.stringify(result.body)}`);
  result = await request('/payments/verify', { method: 'POST', body: JSON.stringify({ bookingId, devBypass: true }) }, cookie);
  assert(result.response.status === 200, `payment completion failed: ${JSON.stringify(result.body)}`);
}

async function cancel(cookie, bookingId) {
  return request(`/bookings/${bookingId}/cancel`, { method: 'PATCH', body: JSON.stringify({ reason: 'Cancellation smoke test' }) }, cookie);
}

async function assertSimulatedRefundState(bookingId) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payments: true, cancellations: true } });
  assert(booking.status === 'CANCELLED', 'booking was not cancelled');
  assert(booking.cancellations.length === 1 && booking.cancellations[0].status === 'PROCESSED', 'simulated refund did not mark cancellation PROCESSED');
  assert(Number(booking.cancellations[0].refundAmount) === Number(booking.totalAmount), 'simulated refund amount did not match paid booking total');
  assert(booking.payments.length === 1 && booking.payments[0].status === 'REFUNDED' && booking.payments[0].refundStatus === 'SUCCEEDED', 'simulated refund changed payment incorrectly');
  assert(booking.payments[0].razorpayRefundId?.startsWith('dev_mock_refund_'), 'simulated refund did not record dev_mock_refund_ ID');
}

async function assertFailedGatewayRefundState(bookingId) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payments: true, cancellations: true } });
  assert(booking.status === 'CANCELLED', 'booking was not cancelled');
  assert(booking.cancellations.length === 1 && booking.cancellations[0].status === 'REQUESTED', 'failed gateway refund did not leave cancellation REQUESTED');
  assert(booking.cancellations[0].refundAmount.toString() === '0', 'failed gateway refund changed refund amount');
  assert(booking.payments.length === 1 && booking.payments[0].status === 'COMPLETED' && booking.payments[0].refundStatus === 'FAILED', 'failed gateway refund changed payment incorrectly');
}

async function main() {
  const bookingIds = [];
  try {
    const ownerCookie = await registerLogin(emails[0], `Cancel Smoke A ${runId}`);
    const otherCookie = await registerLogin(emails[1], `Cancel Smoke B ${runId}`);
    const flightSearch = await request('/flights/search?from=DEL&to=BOM&source=demo', {}, ownerCookie);
    const flight = flightSearch.body.data.flights?.find((f) => f.fareOptions?.length > 0);
    assert(flightSearch.response.status === 200 && flight, 'flight search did not return a usable offer with fares');
    const flightBookingId = await createFlightBooking(ownerCookie, flight.id, flight.fareOptions[0].id);
    bookingIds.push(flightBookingId);
    await initiateAndCompleteMock(ownerCookie, flightBookingId);

    const unauthorized = await cancel(otherCookie, flightBookingId);
    assert(unauthorized.response.status === 404, `unauthorized cancellation returned ${unauthorized.response.status}`);
    console.log('OWNERSHIP: PASS');

    const concurrent = await Promise.all([cancel(ownerCookie, flightBookingId), cancel(ownerCookie, flightBookingId)]);
    assert(concurrent.every((result) => result.response.status === 200), 'concurrent cancellation did not return safely');
    await assertSimulatedRefundState(flightBookingId);
    const flightCancellationCount = await prisma.cancellation.count({ where: { bookingId: flightBookingId } });
    assert(flightCancellationCount === 1, 'concurrent flight cancellation created duplicate records');
    console.log('FLIGHT CANCELLATION + SIMULATED REFUND: PASS');

    const repeated = await cancel(ownerCookie, flightBookingId);
    assert(repeated.response.status === 200, 'repeated cancellation was not idempotent');
    assert(await prisma.cancellation.count({ where: { bookingId: flightBookingId } }) === 1, 'repeated cancellation created another record');
    console.log('REPEATED CANCELLATION: PASS');

    const hotelBookingId = await createHotelBooking(ownerCookie);
    bookingIds.push(hotelBookingId);
    const hotelCancellation = await cancel(ownerCookie, hotelBookingId);
    assert(hotelCancellation.response.status === 200, `hotel cancellation failed: ${JSON.stringify(hotelCancellation.body)}`);
    const hotelState = await prisma.booking.findUnique({ where: { id: hotelBookingId }, include: { cancellations: true, payments: true } });
    assert(hotelState.status === 'CANCELLED' && hotelState.cancellations.length === 1 && hotelState.cancellations[0].status === 'PROCESSED', 'hotel no-payment cancellation state invalid');
    console.log('HOTEL CANCELLATION: PASS');

    if (!process.env.RAZORPAY_KEY_ID) {
      const gatewayBookingId = await createFlightBooking(ownerCookie, flight.id, flight.fareOptions[0].id);
      bookingIds.push(gatewayBookingId);
      await initiateAndCompleteMock(ownerCookie, gatewayBookingId);
      await prisma.payment.updateMany({ where: { bookingId: gatewayBookingId }, data: { paymentProvider: 'RAZORPAY', transactionId: `pay_nonmock_${runId}`, razorpayPaymentId: `pay_nonmock_${runId}` } });
      await prisma.notification.deleteMany({ where: { entityId: gatewayBookingId } });
      const gatewayCancel = await cancel(ownerCookie, gatewayBookingId);
      assert(gatewayCancel.response.status === 200, 'gateway-failed cancellation did not return safely');
      await assertFailedGatewayRefundState(gatewayBookingId);
      const gatewayRefundNotif = await prisma.notification.count({ where: { entityId: gatewayBookingId, type: 'REFUND_COMPLETED' } });
      assert(gatewayRefundNotif === 0, 'refund completion notification created for failed gateway refund');
      console.log('UNAVAILABLE GATEWAY REFUND FAILURE STATE: PASS');
    }

    const ownerUser = await prisma.user.findUnique({ where: { email: emails[0] } });
    const flightNotifications = await prisma.notification.findMany({ where: { userId: ownerUser.id, type: { in: ['BOOKING_CANCELLED', 'REFUND_COMPLETED'] }, entityId: flightBookingId } });
    assert(flightNotifications.filter((notification) => notification.type === 'BOOKING_CANCELLED').length === 1, `duplicate cancellation notification created: ${JSON.stringify(flightNotifications)}`);
    assert(flightNotifications.filter((notification) => notification.type === 'REFUND_COMPLETED').length === 1, `expected single REFUND_COMPLETED notification for simulated refund: ${JSON.stringify(flightNotifications)}`);
    console.log('NOTIFICATIONS: PASS');
  } finally {
    if (bookingIds.length) await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
    await prisma.otpChallenge.deleteMany({ where: { identifier: { in: emails } } });
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    assert(await prisma.user.count({ where: { email: { in: emails } } }) === 0, 'temporary users remain after cleanup');
    console.log('CLEANUP: PASS');
  }
}

main().catch((error) => { console.error(`CANCELLATION REFUND SMOKE FAILED: ${error.message}`); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
