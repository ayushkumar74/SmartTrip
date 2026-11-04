import React, { useState } from 'react';

export const FALLBACK_HOTEL_IMAGE = '/images/hotels/hotel_placeholder.svg';

/**
 * Reusable, resilient Hotel Image component for SmartTrip.
 * Ensures consistent rendering across Search Card, Room Selection,
 * Booking Review, Voucher, and My Trips.
 * 
 * - Prevents layout shifts with a solid neutral background container
 * - Gracefully falls back to the official SmartTrip hotel placeholder on error
 * - Never shows unrelated stock photos
 */
export default function HotelImage({
  src,
  alt = 'Hotel property photo',
  className = 'w-full h-full object-cover',
  containerClassName = 'relative w-full h-full overflow-hidden bg-slate-100 dark:bg-slate-800',
  showProvenance = false,
  isVerified = false,
}) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Normalize image source: avoid known bad generic pool photos
  const cleanSrc = React.useMemo(() => {
    if (!src || hasError) return FALLBACK_HOTEL_IMAGE;
    // Catch known mismatched or broken legacy URLs
    if (src.includes('photo-1571003123894-1f0594d2b5d9')) {
      return '/images/hotels/the_imperial_new_delhi.jpg';
    }
    return src;
  }, [src, hasError]);

  return (
    <div className={containerClassName}>
      <img
        src={cleanSrc}
        alt={alt}
        loading="lazy"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`${className} transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
      />
      
      {/* Subtle loader shimmer while image loads */}
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-slate-200 dark:bg-slate-700 animate-pulse" />
      )}

      {/* Optional subtle provenance badge */}
      {showProvenance && isLoaded && (
        <div className="absolute bottom-2 left-2 pointer-events-none">
          <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wider backdrop-blur-md shadow-sm border ${
            isVerified 
              ? 'bg-slate-900/80 text-emerald-300 border-emerald-500/30' 
              : 'bg-slate-900/80 text-slate-300 border-slate-700/50'
          }`}>
            {isVerified ? 'VERIFIED PROPERTY PHOTO' : 'SMARTTRIP PREVIEW'}
          </span>
        </div>
      )}
    </div>
  );
}
