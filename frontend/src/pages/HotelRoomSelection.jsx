import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, MapPin, Star, Wifi, Utensils, ShieldCheck, ExternalLink } from 'lucide-react';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useSettings } from '../context/SettingsContext';
import HotelImage from '../components/hotels/HotelImage';

const nightsBetween = (checkIn, checkOut) => Math.max(1, Math.ceil((new Date(`${checkOut}T00:00:00`) - new Date(`${checkIn}T00:00:00`)) / 86400000));

export default function HotelRoomSelection() {
  const { t, formatMoney } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state || (() => {
    try {
      return JSON.parse(sessionStorage.getItem('smarttrip_hotel_draft') || 'null');
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    if (location.state?.hotel) {
      try {
        sessionStorage.setItem('smarttrip_hotel_draft', JSON.stringify(location.state));
      } catch (err) {
        console.warn('Failed to cache hotel draft', err);
      }
    }
  }, [location.state]);

  const hotel = state?.hotel;
  const nights = state?.checkIn && state?.checkOut ? nightsBetween(state.checkIn, state.checkOut) : 0;

  if (!hotel || !state?.checkIn || !state?.checkOut) return <div className="max-w-3xl mx-auto py-16 text-center text-red-600">Select a hotel with valid stay dates first.</div>;

  const rawLat = hotel.latitude ?? hotel.location?.lat;
  const rawLng = hotel.longitude ?? hotel.location?.lng;
  const numLat = Number(rawLat);
  const numLng = Number(rawLng);
  const isValidLat = !Number.isNaN(numLat) && numLat >= -90 && numLat <= 90;
  const isValidLng = !Number.isNaN(numLng) && numLng >= -180 && numLng <= 180;
  const isNullIsland = numLat === 0 && numLng === 0;
  const hasCoordinates = Boolean(rawLat !== null && rawLat !== undefined && rawLng !== null && rawLng !== undefined && isValidLat && isValidLng && !isNullIsland);
  const lat = numLat;
  const lng = numLng;

  const rooms = hotel.rooms || [];
  const selectRoom = (room) => {
    const nextState = { ...state, roomId: room.id, room };
    try {
      sessionStorage.setItem('smarttrip_hotel_draft', JSON.stringify(nextState));
    } catch (err) {
      console.warn('Failed to save room selection', err);
    }
    navigate(`/hotels/${hotel.id}/guest-details`, { state: nextState });
  };

  return (
    <div className="bg-page min-h-screen py-6 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-bold text-secondary hover:text-primary"><ArrowLeft className="w-4 h-4" /> {t('hotels.backToHotels')}</button>
        <Card className="overflow-hidden">
          <div className="grid md:grid-cols-[280px_1fr]">
            <div className="w-full h-56 md:h-full">
              <HotelImage 
                src={hotel.images?.[0] || hotel.imageUrl} 
                alt={hotel.name} 
                isVerified={hotel.isImageVerified}
                className="w-full h-56 md:h-full object-cover" 
              />
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: Math.floor(hotel.rating || 0) }, (_, index) => <Star key={index} className="w-4 h-4 fill-yellow-400 text-yellow-400" />)}
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold text-secondary bg-elevated border border-theme-border">
                  Demo inventory
                </span>
                {hasCoordinates && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified Location
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-black text-primary">{hotel.name}</h1>
              <p className="mt-2 flex items-center gap-1 text-sm text-secondary"><MapPin className="w-4 h-4" /> {hotel.address || hotel.city || hotel.location}</p>
              <p className="mt-2 text-sm text-secondary">{hotel.reviewScore ? `${hotel.reviewScore}/10` : 'Highly rated'} {hotel.reviewCount ? `· ${hotel.reviewCount} reviews` : ''}</p>
              <div className="flex flex-wrap gap-2 mt-4">{(hotel.amenities || []).map((amenity) => <span key={amenity} className="inline-flex items-center gap-1 rounded border border-theme-border bg-elevated px-2 py-1 text-xs font-semibold text-secondary"><Check className="w-3 h-3 text-green-600" />{amenity}</span>)}</div>
            </div>
          </div>
        </Card>

        {/* Property Location & Map Section */}
        <Card className="p-5 overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-primary flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-brand-600" />
                  Property Location
                </h2>
                {hasCoordinates ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                    <ShieldCheck className="w-3 h-3" /> Verified Coordinates
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    Unverified Coordinates
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary mt-1">
                {hotel.address || `${hotel.city}, ${hotel.country || 'India'}`}
              </p>
            </div>
            {hasCoordinates && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-elevated hover:bg-theme-border/60 text-xs font-bold text-primary border border-theme-border transition-colors shrink-0"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {hasCoordinates ? (
            <div className="relative w-full h-64 md:h-80 rounded-xl overflow-hidden border border-theme-border shadow-inner bg-elevated">
              <iframe
                title={`Map of ${hotel.name}`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps?q=${lat},${lng}&hl=en&z=15&output=embed`}
              />
            </div>
          ) : (
            <div className="py-8 px-4 rounded-xl border border-dashed border-theme-border bg-elevated/40 text-center">
              <MapPin className="w-8 h-8 text-secondary/40 mx-auto mb-2" />
              <div className="text-sm font-bold text-secondary">
                Exact geographic coordinates unavailable for this property.
              </div>
              <p className="text-xs text-muted mt-1 max-w-md mx-auto">
                {hotel.address || hotel.city}
              </p>
            </div>
          )}
        </Card>

        <div className="flex items-center justify-between"><div><h2 className="text-xl font-black text-primary">{t('hotels.chooseRoom')}</h2><p className="text-sm text-secondary">{state.checkIn} → {state.checkOut} · {nights} · {state.guests || ''}</p></div></div>
        <div className="space-y-4">
          {rooms.map((room) => {
            const nightly = Number(room.price || 0);
            const total = nightly * nights;
            return <Card key={room.id} className="p-5"><div className="grid lg:grid-cols-[1fr_auto] gap-5 items-center"><div><h3 className="text-lg font-black text-primary">{room.name}</h3><div className="flex flex-wrap gap-3 mt-2 text-sm text-secondary"><span className="inline-flex items-center gap-1"><Wifi className="w-4 h-4" /> {room.capacity || 2} {t('common.guests')}</span>{room.mealPlan && <span className="inline-flex items-center gap-1"><Utensils className="w-4 h-4" /> {room.mealPlan}</span>}{room.cancellation && <span className="inline-flex items-center gap-1"><ShieldCheck className="w-4 h-4 text-green-600" /> {room.cancellation}</span>}</div><div className="flex flex-wrap gap-2 mt-3">{(room.amenities || []).map((amenity) => <span key={amenity} className="text-xs font-semibold text-secondary">{amenity}</span>)}</div></div><div className="lg:text-right lg:min-w-48"><div className="text-xs font-bold uppercase tracking-widest text-muted">{t('hotels.perNight')}</div><div className="text-2xl font-black text-primary">{formatMoney(nightly, room.currency || 'INR')}</div><div className="text-sm text-secondary">{nights} × {formatMoney(nightly, room.currency || 'INR')} = {formatMoney(total, room.currency || 'INR')}</div><div className="text-xs text-muted mt-1">{t('hotels.feesTaxesNote')}</div><Button className="mt-3 w-full lg:w-auto bg-blue-600 text-white" onClick={() => selectRoom(room)}>{t('hotels.selectRoom')}</Button></div></div></Card>;
          })}
        </div>
      </div>
    </div>
  );
}
