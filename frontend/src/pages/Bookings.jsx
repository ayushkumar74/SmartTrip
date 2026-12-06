import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { bookingService } from '../services/booking.service';
import Badge from '../components/ui/Badge';
import { triggerBookingTicketDownload } from '../utils/ticketDownload';
import { FileText, Plane, Download, ExternalLink, Loader2 } from 'lucide-react';

export default function Bookings() {
  const { t, formatMoney } = useSettings();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadError, setDownloadError] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const data = await bookingService.getUserBookings();
      if (data?.data?.bookings) {
        setBookings(data.data.bookings);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTicket = async (booking) => {
    setDownloadingId(booking.id);
    setDownloadError(null);
    try {
      await triggerBookingTicketDownload(booking);
    } catch (err) {
      setDownloadError(err?.response?.data?.message || 'Unable to download PDF ticket right now.');
    } finally {
      setDownloadingId(null);
    }
  };

  const getBookingDetails = (booking) => {
    if (booking.flightBooking) {
      const flight = booking.flightBooking;
      const fromCity = flight.departureCity || flight.departureAirport || flight.departureLocation;
      const toCity = flight.arrivalCity || flight.arrivalAirport || flight.arrivalLocation;
      const depCode = flight.departureAirport || flight.departureLocation;
      const arrCode = flight.arrivalAirport || flight.arrivalLocation;
      const seatLabel = flight.seat ? `Seat ${flight.seat}` : null;
      return [
        `${fromCity} (${depCode}) → ${toCity} (${arrCode})`,
        [flight.airline, flight.flightNumber].filter(Boolean).join(' '),
        seatLabel,
      ]
        .filter(Boolean)
        .join(' · ');
    }
    if (booking.hotelBooking) {
      const hotel = booking.hotelBooking;
      const name = hotel.hotelName || hotel.hotel?.name;
      const city = hotel.hotelCity || hotel.hotel?.city;
      const room = hotel.roomType || hotel.room?.name || hotel.room?.type;
      const dates = hotel.checkIn && hotel.checkOut
        ? `${new Date(hotel.checkIn).toLocaleDateString('en-GB')} → ${new Date(hotel.checkOut).toLocaleDateString('en-GB')}`
        : '';
      return [name, city, room, dates].filter(Boolean).join(' · ') || 'N/A';
    }
    if (booking.packageBooking) {
      const pkg = booking.packageBooking;
      const date = pkg.travelDate ? new Date(pkg.travelDate).toLocaleDateString('en-GB') : '';
      return [pkg.packageName, pkg.destination, `${pkg.durationDays} Days`, date].filter(Boolean).join(' · ') || 'N/A';
    }
    return 'N/A';
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">{t('nav.bookings')}</h1>
          <p className="text-secondary">View all your reservation transactions, trip details, and downloadable PDF tickets.</p>
        </div>
        <Link
          to="/my-trips"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors"
        >
          Manage in My Trips <ExternalLink className="w-4 h-4" />
        </Link>
      </div>

      {downloadError ? (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800/40 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {downloadError}
        </div>
      ) : null}

      {loading ? (
        <div className="text-center py-12 text-muted">{t('common.loading')}</div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-12 bg-surface rounded-lg shadow-sm border border-theme-border">
          <FileText className="mx-auto h-12 w-12 text-muted mb-4" />
          <h3 className="text-lg font-medium text-primary">No Bookings Found</h3>
          <p className="text-muted">You haven&apos;t made any reservations yet.</p>
        </div>
      ) : (
        <div className="bg-surface rounded-lg border border-theme-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-page border-b border-theme-border">
                  <th className="p-4 font-semibold text-sm text-secondary">Reference</th>
                  <th className="p-4 font-semibold text-sm text-secondary">Type</th>
                  <th className="p-4 font-semibold text-sm text-secondary">Itinerary &amp; Details</th>
                  <th className="p-4 font-semibold text-sm text-secondary">Amount</th>
                  <th className="p-4 font-semibold text-sm text-secondary">Status</th>
                  <th className="p-4 font-semibold text-sm text-secondary">Date Booked</th>
                  <th className="p-4 font-semibold text-sm text-secondary text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-theme-border">
                {bookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-elevated transition-colors">
                    <td className="p-4">
                      <Link
                        to={`/my-trips/${booking.id}`}
                        className="font-mono text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                      >
                        {booking.bookingReference}
                      </Link>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        {booking.type === 'FLIGHT' ? <Plane className="h-4 w-4 text-blue-500" /> : <FileText className="h-4 w-4 text-muted" />}
                        <span className="text-sm text-secondary">{booking.type}</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-secondary">
                      {getBookingDetails(booking)}
                    </td>
                    <td className="p-4 font-medium text-primary">
                      {formatMoney(booking.totalAmount, booking.currency)}
                    </td>
                    <td className="p-4">
                      <Badge variant={booking.status === 'CONFIRMED' ? 'success' : booking.status === 'PENDING' ? 'warning' : 'default'}>
                        {booking.status}
                      </Badge>
                    </td>
                    <td className="p-4 text-sm text-muted">
                      {new Date(booking.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/my-trips/${booking.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-theme-border bg-page text-xs font-semibold text-primary hover:bg-elevated transition-colors"
                        >
                          Details
                        </Link>
                        {booking.status !== 'PENDING' && booking.status !== 'FAILED' ? (
                          <button
                            type="button"
                            onClick={() => handleDownloadTicket(booking)}
                            disabled={downloadingId === booking.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-60 transition-colors cursor-pointer"
                          >
                            {downloadingId === booking.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            PDF Ticket
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
