import { bookingService } from '../services/booking.service';

export function buildFallbackTicketFilename(booking) {
  const ref = String(booking?.bookingReference || booking?.id || 'BOOKING').replace(/[^A-Za-z0-9-_]/g, '');
  if (booking?.type === 'FLIGHT') return `SmartTrip-Flight-Ticket-${ref}.pdf`;
  if (booking?.type === 'HOTEL') return `SmartTrip-Hotel-Voucher-${ref}.pdf`;
  return `SmartTrip-Booking-${ref}.pdf`;
}

export async function triggerBookingTicketDownload(booking) {
  if (!booking?.id) return null;
  const response = await bookingService.downloadBookingTicketPdf(booking.id);
  const disposition = response?.headers?.['content-disposition'] || response?.headers?.['Content-Disposition'] || '';
  const filenameMatch = String(disposition).match(/filename="?([^"]+)"?/i);
  const filename = filenameMatch?.[1] || buildFallbackTicketFilename(booking);

  const blob = response.data instanceof Blob
    ? response.data
    : new Blob([response.data], { type: 'application/pdf' });

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  return filename;
}
