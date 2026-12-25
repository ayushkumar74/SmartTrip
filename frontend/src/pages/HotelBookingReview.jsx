import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { bookingService } from '../services/booking.service';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Loader2, AlertTriangle, CheckCircle, MapPin, Star, Check, ShieldCheck } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import HotelImage from '../components/hotels/HotelImage';
import DemoCheckoutModal from '../components/checkout/DemoCheckoutModal';

const isDateOnly = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export default function HotelBookingReview() {
  const { t, formatMoney } = useSettings();
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state || (() => {
    try {
      return JSON.parse(sessionStorage.getItem('smarttrip_hotel_draft') || 'null');
    } catch {
      return null;
    }
  })();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [bookingLoading, setBookingLoading] = useState(false);
  const [checkIn, setCheckIn] = useState(state?.checkIn || '');
  const [checkOut, setCheckOut] = useState(state?.checkOut || '');
  const [bookingError, setBookingError] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const isSubmitting = useRef(false);
  const pendingBookingId = useRef(null);

  useEffect(() => {
    if (!state?.hotel) {
      navigate('/hotels');
      return;
    }
    setLoading(false);
  }, [state, navigate]);

  const handleConfirmBooking = async () => {
    if (isSubmitting.current) return;
    
    if (!agreed) {
      setBookingError('You must agree to the terms and conditions.');
      return;
    }

    if (!validStay) {
      setBookingError('Select a valid check-in and check-out date.');
      return;
    }

    isSubmitting.current = true;
    setBookingLoading(true);
    setBookingError('');

    try {
      const hotel = state.hotel;

      const guestData = state.guestData;
      if (!Array.isArray(guestData) || guestData.length === 0) {
        setBookingError('Complete guest details before reviewing the booking.');
        return;
      }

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

      const confirmed = await executeHotelBookingAndPay();
      try { sessionStorage.removeItem('smarttrip_hotel_draft'); } catch {}
      navigate(`/my-trips/${confirmed.id}`, { state: { newBooking: true } });
    } catch (err) {
      setBookingError(err.response?.data?.message || err.message || 'Failed to create booking. Please try again.');
    } finally {
      isSubmitting.current = false;
      setBookingLoading(false);
    }
  };

  const executeHotelBookingAndPay = async (demoDetails = {}) => {
    const hotel = state.hotel;
    const guestData = state.guestData;
    const payload = {
      hotelId: hotel.id,
      roomId: state.roomId || hotel.rooms?.[0]?.id,
      checkIn,
      checkOut,
      guestData,
    };

    let bookingId = pendingBookingId.current;
    if (!bookingId) {
      const response = await bookingService.createHotelBooking(payload);
      bookingId = response.data.booking.id;
      pendingBookingId.current = bookingId;
    }

    const primaryHotelGuest = guestData?.[0];
    await bookingService.payBooking(bookingId, {
      ...demoDetails,
      description: `SmartTrip Hotel · ${hotel.name} (${room?.name || 'Room'})`,
      prefill: {
        name: [primaryHotelGuest?.firstName, primaryHotelGuest?.lastName].filter(Boolean).join(' ').trim(),
        email: primaryHotelGuest?.email || undefined,
        contact: primaryHotelGuest?.mobile || undefined,
      },
    });
    const confirmed = await bookingService.getBookingDetails(bookingId);
    const confirmedBooking = confirmed.data.booking;
    if (confirmedBooking.status && confirmedBooking.status !== 'CONFIRMED') {
      throw new Error(`Payment processed but booking status is ${confirmedBooking.status}. Check My Trips before retrying.`);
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

  const handleCheckoutComplete = (confirmed) => {
    setCheckoutOpen(false);
    pendingBookingId.current = null;
    try { sessionStorage.removeItem('smarttrip_hotel_draft'); } catch {}
    if (confirmed?.bookingId) {
      navigate(`/my-trips/${confirmed.bookingId}`, { state: { newBooking: true } });
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (error || !state?.hotel) return <div className="text-center py-12 text-red-600">{error}</div>;

  const hotel = state.hotel;
  const checkInDate = checkIn ? new Date(`${checkIn}T00:00:00`) : null;
  const checkOutDate = checkOut ? new Date(`${checkOut}T00:00:00`) : null;
  const validStay = isDateOnly(checkIn) && isDateOnly(checkOut) && checkInDate && checkOutDate && checkOutDate > checkInDate;
  const nights = validStay ? Math.ceil((checkOutDate - checkInDate) / (1000 * 3600 * 24)) : 0;
  const room = state.room || hotel.rooms?.find((candidate) => candidate.id === state.roomId) || hotel.rooms?.[0];
  const roomPrice = Number(room?.price);
  const roomCurrency = room?.currency || 'INR';
  const hasRoomPrice = Number.isFinite(roomPrice) && roomPrice >= 0;
  const primaryGuest = state.guestData?.[0];

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold font-heading text-primary">{t('hotels.reviewBooking')}</h1>
          <p className="text-muted text-sm mt-1">{t('hotels.reviewSubtitle')}</p>
        </div>
      </div>

      {bookingError && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 rounded-lg flex items-start gap-3 shadow-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <span className="font-medium">{bookingError}</span>
        </div>
      )}

      {!validStay && (
        <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 rounded-lg text-sm font-semibold shadow-sm flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <span>Check-in and check-out dates are required, and check-out must be after check-in.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-sm border-theme-border">
            <CardHeader title={t('hotels.hotelSummary')} className="mb-4 pb-4 border-b border-theme-border" />
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div className="w-full sm:w-48 h-32 shrink-0">
                <HotelImage 
                  src={hotel.images?.[0] || hotel.imageUrl} 
                  alt={hotel.name} 
                  isVerified={hotel.isImageVerified}
                  className="w-full h-full object-cover rounded-lg shadow-sm border border-theme-border"
                />
              </div>
              <div className="flex-1 w-full">
                <div className="flex mb-1">
                  {[...Array(Math.floor(hotel.rating || 0))].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <h3 className="text-xl font-black text-primary mb-1">{hotel.name}</h3>
                <div className="flex items-center text-sm font-medium text-secondary mb-4">
                  <MapPin className="w-4 h-4 mr-1 shrink-0 text-muted" />
                  {hotel.address || hotel.location}
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 p-4 bg-surface rounded-lg border border-theme-border">
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1">Check-in</p>
                    <input type="date" min={new Date().toISOString().slice(0, 10)} value={checkIn} onChange={(e) => { const value = e.target.value; setCheckIn(value); if (checkOut && (!isDateOnly(value) || value >= checkOut)) setCheckOut(''); setBookingError(''); }} className="font-bold text-primary bg-transparent border-none p-0 w-full focus:ring-0 text-sm" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1">Check-out</p>
                    <input type="date" min={checkIn || undefined} value={checkOut} onChange={(e) => { const value = e.target.value; setCheckOut(isDateOnly(value) && checkIn && value > checkIn ? value : ''); setBookingError(''); }} className="font-bold text-primary bg-transparent border-none p-0 w-full focus:ring-0 text-sm" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1">Duration</p>
                    <p className="font-bold text-primary text-sm">{nights} night{nights !== 1 ? 's' : ''}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1">Capacity</p>
                    <p className="font-bold text-primary text-sm">{state.guests || '2 Guests, 1 Room'}</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="shadow-sm border-theme-border">
            <CardHeader title={t('hotels.roomDetails')} className="mb-4 pb-4 border-b border-theme-border" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-5 gap-x-4 text-sm">
              <div className="md:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Room Type</p>
                <p className="font-bold text-primary text-base">{room?.name || hotel.roomType || 'Standard Room'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Occupancy</p>
                <p className="font-medium text-primary">{room?.occupancy || 'Standard'}</p>
              </div>
              {room?.mealPlan && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Meal Plan</p>
                  <p className="font-medium text-primary">{room.mealPlan}</p>
                </div>
              )}
              {room?.cancellationPolicy && (
                <div className="md:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Cancellation Policy</p>
                  <p className="font-medium text-emerald-600">{room.cancellationPolicy}</p>
                </div>
              )}
              {room?.inclusions && Array.isArray(room.inclusions) && room.inclusions.length > 0 && (
                <div className="md:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Room Inclusions</p>
                  <div className="flex flex-wrap gap-2">
                    {room.inclusions.map((inc, idx) => (
                      <span key={idx} className="bg-brand-50 text-brand-700 border border-brand-100 text-xs font-semibold px-2 py-1 rounded dark:bg-brand-900/20 dark:border-brand-800/50 dark:text-brand-300">
                        <Check className="w-3 h-3 inline mr-1" />{inc}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>

          <Card className="shadow-sm border-theme-border">
            <CardHeader title={t('hotels.guestDetails')} className="mb-4 pb-4 border-b border-theme-border" />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-y-5 gap-x-4 text-sm">
              <div className="col-span-2 md:col-span-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Primary Guest</p>
                <p className="font-bold text-primary text-base">{primaryGuest ? `${primaryGuest.title || ''} ${primaryGuest.firstName || ''} ${primaryGuest.lastName || ''}`.trim() : 'Guest details required'}</p>
              </div>
              {primaryGuest?.gender && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Gender</p>
                  <p className="font-bold text-primary">{primaryGuest.gender}</p>
                </div>
              )}
              {primaryGuest?.nationality && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Nationality</p>
                  <p className="font-bold text-primary">{primaryGuest.nationality}</p>
                </div>
              )}
              <div className="col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Contact</p>
                <p className="font-bold text-primary">{primaryGuest?.email || 'N/A'} <span className="text-muted mx-1">|</span> {primaryGuest?.mobile || 'N/A'}</p>
              </div>
              {primaryGuest?.specialRequest && (
                <div className="col-span-2 md:col-span-3 pt-3 border-t border-theme-border">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Special Request</p>
                  <p className="font-medium text-primary italic">"{primaryGuest.specialRequest}"</p>
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="shadow-sm border-theme-border sticky top-6">
            <h3 className="font-black text-xl text-primary mb-5">{t('hotels.priceSummary')}</h3>
            
            <div className="space-y-3 text-sm font-medium text-secondary mb-6">
              <div className="flex justify-between items-center">
                <span>Room Subtotal ({nights} night{nights === 1 ? '' : 's'})</span>
                <span className="font-bold text-primary">{validStay && hasRoomPrice ? formatMoney(roomPrice * nights, roomCurrency) : 'Unavailable'}</span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b border-theme-border">
                <div>
                  <span>Platform & Service Fee</span>
                  <span className="text-[11px] text-muted block font-normal">Fixed fee per booking</span>
                </div>
                <span className="font-bold text-primary">{validStay && hasRoomPrice ? formatMoney(45, roomCurrency) : 'Unavailable'}</span>
              </div>
              
              {room?.discount && (
                <div className="flex justify-between items-center text-emerald-600 pb-4 border-b border-theme-border">
                  <span>Discount applied</span>
                  <span className="font-bold">-{formatMoney(room.discount, roomCurrency)}</span>
                </div>
              )}
              
              <div className="flex justify-between items-center pt-2">
                <span className="font-black text-lg text-primary">{t('booking.review.totalAmount')}</span>
                <span className="text-2xl font-black text-brand-600">
                  {validStay && hasRoomPrice ? formatMoney((roomPrice * nights) + 45 - (room?.discount || 0), roomCurrency) : 'Unavailable'}
                </span>
              </div>
            </div>

            <div className="mb-6 bg-brand-50 dark:bg-brand-900/20 p-3 rounded flex items-start gap-3 border border-brand-100 dark:border-brand-800/50">
              <input 
                type="checkbox" 
                id="terms" 
                className="mt-0.5 h-4 w-4 rounded border-theme-border text-brand-600 focus:ring-brand-500"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
              />
              <label htmlFor="terms" className="text-xs font-medium text-brand-800 dark:text-brand-300 leading-relaxed cursor-pointer">
                {t('hotels.termsAgree')}
              </label>
            </div>
            
            <Button 
              fullWidth 
              size="lg" 
              className="text-base font-bold shadow-sm"
              onClick={handleConfirmBooking}
              isLoading={bookingLoading}
              disabled={!agreed || !validStay || !hasRoomPrice}
            >
              {t('hotels.confirmBooking')}
            </Button>
            
            <div className="mt-5 flex items-center justify-center gap-1.5 text-xs font-medium text-muted text-center">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" /> Review stay dates and cancellation rules before payment.
            </div>
          </Card>
        </div>
      </div>

      <DemoCheckoutModal
        isOpen={checkoutOpen}
        amount={(roomPrice * nights) + 45 - (room?.discount || 0)}
        currency={roomCurrency}
        bookingType="HOTEL"
        summaryTitle={hotel.name}
        summarySubtitle={`${room?.name || 'Room'} · ${nights} night${nights === 1 ? '' : 's'}`}
        priceBreakdown={[
          { label: `${room?.name || 'Room'} (${nights} night${nights === 1 ? '' : 's'})`, amount: roomPrice * nights },
          { label: 'Taxes & Service Fees', amount: 45 },
          ...(room?.discount > 0 ? [{ label: 'Property Discount', amount: -room.discount }] : []),
        ]}
        onConfirmPayment={(paymentMeta) => executeHotelBookingAndPay(paymentMeta)}
        onReconcilePayment={async () => {
          if (!pendingBookingId.current) return null;
          const res = await bookingService.getBookingDetails(pendingBookingId.current);
          const b = res?.data?.booking;
          const latest = Array.isArray(b?.payments) ? b.payments[0] : null;
          return b ? { bookingId: b.id, bookingReference: b.bookingReference, bookingStatus: b.status, paymentStatus: latest?.status || 'PENDING', transactionId: latest?.transactionId || null } : null;
        }}
        onComplete={handleCheckoutComplete}
        onCancel={() => {
          setCheckoutOpen(false);
          setBookingError('Payment checkout cancelled. No booking was created.');
        }}
      />
    </div>
  );
}
