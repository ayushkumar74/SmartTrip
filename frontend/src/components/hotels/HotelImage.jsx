import React, { useEffect, useMemo, useRef, useState } from 'react';

export const FALLBACK_HOTEL_IMAGE = '/images/hotels/hotel_placeholder.svg';

/**
 * Reusable, resilient Hotel Image component for SmartTrip.
 * Ensures consistent rendering across Search Card, Room Selection,
 * Booking Review, Voucher, and My Trips.
 */
export default function HotelImage({
  src,
  alt = 'Hotel property photo',
  className = 'w-full h-full object-cover',
  containerClassName = 'relative w-full h-full overflow-hidden bg-elevated',
  showProvenance = false,
  isVerified = false,
}) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef(null);

  // Normalize image source: avoid known bad generic pool photos
  const cleanSrc = useMemo(() => {
    if (!src || hasError) return FALLBACK_HOTEL_IMAGE;
    if (src.includes('photo-1571003123894-1f0594d2b5d9')) {
      return '/images/hotels/the_imperial_new_delhi.jpg';
    }
    return src;
  }, [src, hasError]);

  useEffect(() => {
    setHasError(false);
    setIsLoaded(Boolean(imgRef.current?.complete && imgRef.current?.naturalWidth > 0));
  }, [src]);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [cleanSrc]);

  return (
    <div className={containerClassName}>
      <img
        ref={imgRef}
        key={cleanSrc}
        src={cleanSrc}
        alt={alt}
        loading="eager"
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (cleanSrc !== FALLBACK_HOTEL_IMAGE) {
            setHasError(true);
          } else {
            setIsLoaded(true);
          }
        }}
        className={`${className} transition-opacity duration-200 ${isLoaded || hasError ? 'opacity-100' : 'opacity-0'}`}
      />

      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-elevated animate-pulse" />
      )}

      {showProvenance && isLoaded && (
        <div className="absolute bottom-2 left-2 pointer-events-none">
          <span
            className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wider backdrop-blur-md shadow-sm border ${
              isVerified && !hasError
                ? 'bg-slate-900/80 text-emerald-300 border-emerald-500/30'
                : 'bg-slate-900/80 text-slate-300 border-slate-700/50'
            }`}
          >
            {isVerified && !hasError ? 'VERIFIED PROPERTY PHOTO' : 'SMARTTRIP PREVIEW'}
          </span>
        </div>
      )}
    </div>
  );
}
