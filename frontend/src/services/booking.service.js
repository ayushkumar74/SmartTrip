import api from './api';
import { paymentAdapter } from './paymentAdapter';

export const bookingService = {
  /** Create a flight booking — sends only flightId + passengerData. */
  createBooking: async (bookingPayload) => {
    const response = await api.post('/bookings', bookingPayload);
    return response.data;
  },

  /** Create a hotel booking — sends hotelId + roomId + dates + guestData. */
  createHotelBooking: async (bookingPayload) => {
    const response = await api.post('/bookings/hotel', bookingPayload);
    return response.data;
  },

  /** Create a package booking — sends packageId + travelDate + guestData. */
  createPackageBooking: async (bookingPayload) => {
    const response = await api.post('/bookings/package', bookingPayload);
    return response.data;
  },

  /** List all bookings for the authenticated user. */
  getUserBookings: async () => {
    const response = await api.get('/bookings');
    return response.data;
  },

  /** Get full booking detail. */
  getBookingDetails: async (bookingId) => {
    const response = await api.get(`/bookings/${bookingId}`);
    return response.data;
  },

  /** Download authoritative e-ticket PDF blob for a booking. */
  downloadBookingTicketPdf: async (bookingId) => {
    const response = await api.get(`/bookings/${bookingId}/ticket`, {
      responseType: 'blob',
    });
    return response;
  },

  /** Cancel a booking. */
  cancelBooking: async (bookingId, reason = 'User requested cancellation') => {
    const response = await api.patch(`/bookings/${bookingId}/cancel`, { reason });
    return response.data;
  },

  // ── Payment Gateway Adapter Delegation ─────────────────────────────────────

  getPaymentMode: async () => paymentAdapter.getConfig(),

  initiatePayment: async (bookingId) => paymentAdapter.createOrder(bookingId),

  verifyPayment: async (bookingId, verificationData) =>
    paymentAdapter.verifyPayment(bookingId, verificationPayloadOrRaw(verificationData)),

  reportPaymentFailure: async (bookingId) => paymentAdapter.recordPaymentFailure(bookingId),

  payBooking: async (bookingId, demoDetails = {}) =>
    paymentAdapter.executeBookingPayment(bookingId, demoDetails),

  getPaymentStatus: async (bookingId) => paymentAdapter.getPaymentStatus(bookingId),
};

function verificationPayloadOrRaw(data) {
  return data || {};
}
