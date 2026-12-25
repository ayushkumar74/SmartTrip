import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { bookingService } from '../services/booking.service';
import { tripService } from '../services/trip.service';
import { Loader2, Plane, Calendar, MapPin, Search, Sparkles, Building2, ChevronRight, CheckCircle2, Package, Download } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import AirlineLogo from '../components/flights/AirlineLogo';
import { triggerBookingTicketDownload } from '../utils/ticketDownload';

function StatusBadge({ status }) {
  const map = {
    CONFIRMED: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    PENDING:   'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    CANCELLED: 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
    COMPLETED: 'bg-elevated text-secondary border-theme-border',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${map[status] || 'bg-elevated text-secondary border-theme-border'}`}>
      {status?.toLowerCase()}
    </span>
  );
}

export default function MyTrips() {
  const { t, formatCurrency } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const showSuccess = location.state?.newBooking;
  const isManageBookingsRoute = location.pathname === '/manage-bookings';
  const [activeTab, setActiveTab] = useState('upcoming');

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [itineraryTrips, setItineraryTrips] = useState([]);
  const [tripsLoading, setTripsLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  const handleDownloadTicket = async (e, booking) => {
    e.stopPropagation();
    if (!booking?.id || downloadingId) return;
    try {
      setDownloadingId(booking.id);
      await triggerBookingTicketDownload(booking);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to download e-ticket.');
    } finally {
      setDownloadingId(null);
    }
  };

  useEffect(() => {
    bookingService.getUserBookings()
      .then(d => setBookings(d.data.bookings || []))
      .catch(() => setError('Failed to load bookings.'))
      .finally(() => setLoading(false));

    tripService.listTrips()
      .then(d => setItineraryTrips(d.data?.trips || []))
      .catch(() => {})
      .finally(() => setTripsLoading(false));
  }, []);

  const now = new Date();
  const getBookingDate = (b) => {
    if (b.type === 'FLIGHT') return b.flightBooking?.departureTime;
    if (b.type === 'HOTEL') return b.hotelBooking?.checkIn;
    if (b.type === 'PACKAGE') return b.packageBooking?.travelDate || b.createdAt;
    return b.createdAt;
  };
  const upcoming = bookings.filter(b => {
    if (!['PENDING', 'CONFIRMED'].includes(b.status)) return false;
    const d = getBookingDate(b);
    return d && new Date(d) >= now;
  });
  const completed = bookings.filter(b => {
    if (b.status === 'COMPLETED' || b.status === 'CANCELLED') return true;
    const d = getBookingDate(b);
    return Boolean(d && new Date(d) < now);
  });
  const tabBookings = activeTab === 'upcoming' ? upcoming : completed;

  if (loading && tripsLoading) return (
    <div className="flex justify-center py-24">
      <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
    </div>
  );

  return (
    <div>
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-primary">
            {isManageBookingsRoute ? t('bookings.title') : t('myTrips.title')}
          </h1>
          <p className="text-sm text-secondary mt-0.5">{t('myTrips.subtitle')}</p>
        </div>
        <button
          onClick={() => navigate('/flights')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-600 text-white text-sm font-semibold rounded-lg hover:bg-brand-700 transition-colors shadow-sm"
        >
          <Search className="w-4 h-4" /> {t('dashboard.searchFlights')}
        </button>
      </div>

      {/* Success toast */}
      {showSuccess && (
        <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 rounded-xl flex items-center gap-2 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          Booking created successfully! It may take a moment to confirm.
        </div>
      )}

      {/* Itinerary trips */}
      {!tripsLoading && itineraryTrips.length > 0 && (
        <div className="mb-10">
          <h2 className="text-base font-bold text-primary mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-500" /> Planned Itineraries
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {itineraryTrips.map(trip => (
              <div key={trip.id} className="bg-surface border border-theme-border rounded-xl p-4 hover:shadow-md hover:border-brand-300 dark:hover:border-brand-700 transition-all cursor-pointer">
                <div className="font-semibold text-primary mb-1 truncate">{trip.title}</div>
                {trip.destination && (
                  <div className="text-xs text-secondary flex items-center gap-1 mb-2">
                    <MapPin className="w-3 h-3" />{trip.destination.name}, {trip.destination.country}
                  </div>
                )}
                {trip.startDate && (
                  <div className="text-xs text-secondary flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(trip.startDate).toLocaleDateString('en-GB')} → {new Date(trip.endDate).toLocaleDateString('en-GB')}
                  </div>
                )}
                <div className="mt-3 pt-3 border-t border-theme-border text-xs text-muted">
                  {trip._count?.days ?? 0} day{trip._count?.days !== 1 ? 's' : ''} planned
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bookings tabs */}
      <div className="mb-6">
        <div className="border-b border-theme-border flex gap-6">
          {[
            { key: 'upcoming', label: t('myTrips.upcoming'), count: upcoming.length },
            { key: 'past', label: t('myTrips.pastCancelled'), count: completed.length },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === tab.key
                  ? 'border-brand-600 text-brand-600 dark:text-brand-400'
                  : 'border-transparent text-secondary hover:text-primary'
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${
                  activeTab === tab.key ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400' : 'bg-elevated text-secondary'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 text-sm p-4 rounded-xl mb-6">{error}</div>
      )}

      {/* Booking list */}
      {!loading && tabBookings.length === 0 ? (
        <div className="bg-surface border border-dashed border-theme-border rounded-2xl text-center py-16 px-4">
          <div className="w-16 h-16 rounded-full bg-elevated flex items-center justify-center mx-auto mb-4">
            <Plane className="w-8 h-8 text-muted" />
          </div>
          <p className="font-semibold text-primary mb-1">
            {activeTab === 'upcoming' ? t('myTrips.none') : 'No past trips yet'}
          </p>
          <p className="text-sm text-muted mb-6">
            {activeTab === 'upcoming'
              ? t('myTrips.subtitle')
              : 'Completed or cancelled bookings will appear here.'}
          </p>
          {activeTab === 'upcoming' && (
            <button
              onClick={() => navigate('/flights')}
              className="px-6 py-2.5 bg-brand-600 text-white rounded-lg text-sm font-semibold hover:bg-brand-700 transition-colors"
            >
              {t('dashboard.searchFlights')}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {tabBookings.map(booking => {
            const flight = booking.flightBooking;
            const hotel = booking.hotelBooking;
            const pkg = booking.packageBooking;
            const isHotel = booking.type === 'HOTEL';
            const isPackage = booking.type === 'PACKAGE';

            return (
              <div
                key={booking.id}
                onClick={() => navigate(`/my-trips/${booking.id}`)}
                className="bg-surface border border-theme-border rounded-xl hover:shadow-md hover:border-brand-300 dark:hover:border-brand-700 transition-all duration-200 cursor-pointer flex items-center overflow-hidden group"
              >
                {/* Type indicator */}
                <div className={`w-1 self-stretch rounded-l-xl shrink-0 ${isHotel ? 'bg-indigo-500' : isPackage ? 'bg-emerald-500' : 'bg-brand-500'}`} />

                {/* Icon */}
                <div className="px-4 py-4 shrink-0">
                  {isHotel ? (
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-indigo-50 dark:bg-indigo-950/50">
                      <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                  ) : isPackage ? (
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-emerald-50 dark:bg-emerald-950/50">
                      <Package className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                  ) : flight ? (
                    <AirlineLogo
                      logoUrl={flight.airlineLogoUrl}
                      airlineCode={flight.airlineCode}
                      airlineName={flight.airline}
                      className="w-10 h-10"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-50 dark:bg-blue-950/50">
                      <Plane className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                    </div>
                  )}
                </div>

                {/* Main info */}
                <div className="flex-1 min-w-0 py-4 pr-4">
                  {flight && (
                    <>
                      <div className="font-semibold text-primary text-sm">
                        {flight.departureLocation} → {flight.arrivalLocation}
                      </div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <div className="flex items-center gap-1 text-xs text-muted">
                          <Calendar className="w-3 h-3" />
                          {new Date(flight.departureTime).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                        <StatusBadge status={booking.status} />
                        {booking.bookingReference && (
                          <span className="text-xs text-muted font-mono">#{booking.bookingReference.toUpperCase()}</span>
                        )}
                      </div>
                      {flight.flightNumber && (
                        <div className="text-xs text-muted mt-1">
                          {flight.airline ? `${flight.airline} · ` : ''}{flight.flightNumber}
                        </div>
                      )}
                    </>
                  )}
                  {hotel && (
                    <>
                      <div className="font-semibold text-primary text-sm">{hotel.hotelName}</div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <div className="flex items-center gap-1 text-xs text-muted">
                          <Calendar className="w-3 h-3" />
                          {new Date(hotel.checkIn).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – {new Date(hotel.checkOut).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                        <StatusBadge status={booking.status} />
                      </div>
                      {hotel.roomType && (
                        <div className="text-xs text-muted mt-1">{hotel.roomType} · {hotel.guests} guest{hotel.guests > 1 ? 's' : ''}</div>
                      )}
                    </>
                  )}
                  {pkg && (
                    <>
                      <div className="font-semibold text-primary text-sm">{pkg.packageName}</div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <div className="flex items-center gap-1 text-xs text-muted">
                          <Calendar className="w-3 h-3" />
                          {pkg.travelDate ? new Date(pkg.travelDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Flexible'}
                        </div>
                        <StatusBadge status={booking.status} />
                        {booking.bookingReference && (
                          <span className="text-xs text-muted font-mono">#{booking.bookingReference.toUpperCase()}</span>
                        )}
                      </div>
                      <div className="text-xs text-muted mt-1">
                        {pkg.destination} · {pkg.durationDays} Days · {pkg.travelers} Traveler{pkg.travelers > 1 ? 's' : ''}
                      </div>
                    </>
                  )}
                </div>

                {/* Download + Amount + arrow */}
                <div className="shrink-0 pr-4 flex items-center gap-3">
                  {booking.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      onClick={(e) => handleDownloadTicket(e, booking)}
                      disabled={downloadingId === booking.id}
                      aria-label={`Download ticket for ${booking.bookingReference}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-theme-border bg-elevated hover:bg-brand-50 dark:hover:bg-brand-950/50 text-xs font-bold text-accent transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {downloadingId === booking.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span className="hidden md:inline">Download Ticket</span>
                    </button>
                  )}
                  <div className="text-right hidden sm:block">
                    <div className="text-xs text-muted">{t('common.total')}</div>
                    <div className="font-bold text-primary text-sm">{formatCurrency(parseFloat(booking.totalAmount) || 0, booking.currency)}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted group-hover:text-brand-500 transition-colors" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
