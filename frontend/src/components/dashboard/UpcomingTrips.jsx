import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingService } from '../../services/booking.service';
import { useSettings } from '../../context/SettingsContext';
import { Plane, Building2, Calendar, ChevronRight, Loader2, Package } from 'lucide-react';

function StatusBadge({ status }) {
  if (status === 'CONFIRMED') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/50">
      Confirmed
    </span>
  );
  if (status === 'PENDING') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/50">
      Pending
    </span>
  );
  return null;
}

export default function UpcomingTrips() {
  const navigate = useNavigate();
  const { t, language } = useSettings();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const dateLocale = language === 'hi' ? 'hi-IN' : 'en-GB';

  useEffect(() => {
    let mounted = true;
    bookingService.getUserBookings()
      .then((data) => {
        if (!mounted || !data?.data?.bookings) return;
        const now = new Date();
        const getDate = (b) => {
          if (b.type === 'FLIGHT') return b.flightBooking?.departureTime;
          if (b.type === 'HOTEL') return b.hotelBooking?.checkIn;
          if (b.type === 'PACKAGE') return b.packageBooking?.travelDate;
          return null;
        };
        const upcoming = data.data.bookings
          .filter((b) => {
            if (!['PENDING', 'CONFIRMED'].includes(b.status)) return false;
            const d = getDate(b);
            return d && new Date(d) > now;
          })
          .sort((a, b) => new Date(getDate(a)) - new Date(getDate(b)));
        setTrips(upcoming);
      })
      .catch(() => {})
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 text-accent animate-spin" />
      </div>
    );
  }

  if (trips.length === 0) {
    return (
      <section>
        <div className="flex items-end justify-between mb-5">
          <div>
            <p className="text-xs font-semibold text-accent uppercase tracking-widest mb-1">{t('nav.myTrips')}</p>
            <h2 className="text-2xl font-bold text-primary">{t('dashboard.upcoming.title')}</h2>
          </div>
        </div>
        <div className="bg-surface border border-theme-border rounded-xl p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-brand-50 dark:bg-brand-950/50 flex items-center justify-center mx-auto mb-4">
            <Plane className="w-7 h-7 text-accent" />
          </div>
          <p className="font-semibold text-primary mb-1">{t('dashboard.upcoming.none')}</p>
          <p className="text-sm text-secondary mb-5">{t('myTrips.subtitle')}</p>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="px-5 py-2.5 bg-brand-600 text-white rounded-lg text-sm font-semibold hover:bg-brand-700 transition-colors cursor-pointer"
          >
            {t('dashboard.search.button')}
          </button>
        </div>
      </section>
    );
  }

  const displayed = trips.slice(0, 3);

  return (
    <section>
      <div className="flex items-end justify-between mb-5">
        <div>
          <p className="text-xs font-semibold text-accent uppercase tracking-widest mb-1">{t('nav.myTrips')}</p>
          <h2 className="text-2xl font-bold text-primary">{t('dashboard.upcoming.title')}</h2>
        </div>
        <button
          onClick={() => navigate('/my-trips')}
          className="text-sm font-semibold text-accent hover:text-accent-hover flex items-center gap-1 group cursor-pointer"
        >
          {t('common.viewAll')} <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      <div className="space-y-3">
        {displayed.map((trip) => {
          if (trip.type === 'FLIGHT' && trip.flightBooking) {
            const f = trip.flightBooking;
            const depDate = new Date(f.departureTime);
            const arrDate = new Date(f.arrivalTime);
            return (
              <div
                key={trip.id}
                onClick={() => navigate(`/my-trips/${trip.id}`)}
                className="group cursor-pointer bg-surface border border-theme-border rounded-xl hover:border-brand-400 hover:shadow-sm transition-all duration-200 flex items-center overflow-hidden"
              >
                <div className="w-1 self-stretch bg-brand-500 rounded-l-xl shrink-0" />

                <div className="px-4 py-4 shrink-0">
                  <div className="w-10 h-10 rounded-full bg-brand-50 dark:bg-brand-950/60 flex items-center justify-center">
                    <Plane className="w-5 h-5 text-accent" />
                  </div>
                </div>

                <div className="flex-1 min-w-0 py-4 pr-4">
                  <div className="flex items-center gap-3">
                    <div className="text-center shrink-0">
                      <div className="text-lg font-bold text-primary">
                        {depDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="text-xs font-semibold text-secondary uppercase">{f.departureLocation}</div>
                    </div>

                    <div className="flex-1 flex flex-col items-center gap-0.5 min-w-0">
                      <div className="w-full flex items-center gap-1">
                        <div className="h-px bg-theme-border flex-1" />
                        <Plane className="w-3.5 h-3.5 text-muted shrink-0" />
                        <div className="h-px bg-theme-border flex-1" />
                      </div>
                      <div className="text-[10px] text-muted font-medium truncate">
                        {f.provider || ''} {f.flightNumber || ''}
                      </div>
                    </div>

                    <div className="text-center shrink-0">
                      <div className="text-lg font-bold text-primary">
                        {arrDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="text-xs font-semibold text-secondary uppercase">{f.arrivalLocation}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <div className="flex items-center gap-1 text-xs text-muted">
                      <Calendar className="w-3 h-3" />
                      {depDate.toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                    <StatusBadge status={trip.status} />
                    {trip.bookingReference && (
                      <span className="text-xs text-muted font-mono">#{trip.bookingReference.toUpperCase()}</span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 pr-4">
                  <ChevronRight className="w-4 h-4 text-muted group-hover:text-accent transition-colors" />
                </div>
              </div>
            );
          }

          if (trip.type === 'HOTEL' && trip.hotelBooking) {
            const h = trip.hotelBooking;
            const checkIn = new Date(h.checkIn);
            const checkOut = new Date(h.checkOut);
            const nights = Math.max(1, Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24)));
            return (
              <div
                key={trip.id}
                onClick={() => navigate(`/my-trips/${trip.id}`)}
                className="group cursor-pointer bg-surface border border-theme-border rounded-xl hover:border-indigo-400 hover:shadow-sm transition-all duration-200 flex items-center overflow-hidden"
              >
                <div className="w-1 self-stretch bg-indigo-500 rounded-l-xl shrink-0" />

                <div className="px-4 py-4 shrink-0">
                  <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                </div>

                <div className="flex-1 min-w-0 py-4 pr-4">
                  <div className="font-bold text-primary text-sm truncate">{h.hotelName}</div>
                  <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                    <div className="flex items-center gap-1 text-xs text-muted">
                      <Calendar className="w-3 h-3" />
                      {checkIn.toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' })}
                      {' – '}
                      {checkOut.toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' })}
                      {' · '}
                      {nights} {nights > 1 ? t('common.nights') : t('common.night')}
                    </div>
                    <StatusBadge status={trip.status} />
                  </div>
                  {h.roomType && (
                    <div className="text-xs text-muted mt-1">{h.roomType} · {h.guests} {t('common.travelers')}</div>
                  )}
                </div>

                <div className="shrink-0 pr-4">
                  <ChevronRight className="w-4 h-4 text-muted group-hover:text-indigo-500 transition-colors" />
                </div>
              </div>
            );
          }

          if (trip.type === 'PACKAGE' && trip.packageBooking) {
            const p = trip.packageBooking;
            const travelDate = p.travelDate ? new Date(p.travelDate) : null;
            return (
              <div
                key={trip.id}
                onClick={() => navigate(`/my-trips/${trip.id}`)}
                className="group cursor-pointer bg-surface border border-theme-border rounded-xl hover:border-emerald-400 hover:shadow-sm transition-all duration-200 flex items-center overflow-hidden"
              >
                <div className="w-1 self-stretch bg-emerald-500 rounded-l-xl shrink-0" />
                <div className="px-4 py-4 shrink-0">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center">
                    <Package className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>
                <div className="flex-1 min-w-0 py-4 pr-4">
                  <div className="font-bold text-primary text-sm truncate">{p.packageName}</div>
                  <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                    <div className="flex items-center gap-1 text-xs text-muted">
                      <Calendar className="w-3 h-3" />
                      {travelDate ? travelDate.toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Flexible'}
                      {' · '}
                      {p.durationDays} {t('common.days')}
                    </div>
                    <StatusBadge status={trip.status} />
                  </div>
                  <div className="text-xs text-muted mt-1">{p.destination} · {p.travelers} {p.travelers > 1 ? t('common.travelers') : t('common.traveler')}</div>
                </div>
                <div className="shrink-0 pr-4">
                  <ChevronRight className="w-4 h-4 text-muted group-hover:text-emerald-500 transition-colors" />
                </div>
              </div>
            );
          }

          return null;
        })}
      </div>
    </section>
  );
}
