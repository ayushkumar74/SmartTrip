import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Approved SmartTrip Standalone Icon Mark
 * Derived directly from the approved SmartTrip wordmark badge:
 *   - Purple-to-electric-blue gradient rounded badge
 *   - Signature cyan-blue lower-right curved wave accent
 *   - Orange location pin + curved flight trail + white banking airplane
 * Used for compact icon-only placements and matches /favicon.svg.
 */
export function BrandSymbol({ className = 'w-8 h-8', isWhite = false }) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      data-brand="smarttrip-icon"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="4" y1="56" x2="60" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6B00F5" />
          <stop offset="50%" stopColor="#3F19E0" />
          <stop offset="100%" stopColor="#0256FF" />
        </linearGradient>
        <linearGradient id={`${uid}-cyan`} x1="20" y1="62" x2="60" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#00D4FF" />
        </linearGradient>
        <linearGradient id={`${uid}-pin`} x1="22" y1="16" x2="22" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFB319" />
          <stop offset="100%" stopColor="#FF8800" />
        </linearGradient>
        <clipPath id={`${uid}-clip`}>
          <rect x="3" y="3" width="58" height="58" rx="16" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${uid}-clip)`}>
        <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${uid}-bg)`} />
        <path d="M12 62 C36 60 52 50 62 28 L62 62 Z" fill="#007DFF" fillOpacity="0.7" />
        <path d="M18 62 C41 60 55 51 62 34 L62 62 Z" fill={`url(#${uid}-cyan)`} />
        <path
          d="M23 44 C32 45 41 40 44 31"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeOpacity="0.88"
          strokeDasharray="1 4.2"
          fill="none"
        />
        <path
          d="M22 15 C15.4 15 10 20.2 10 26.8 C10 35.5 22 47 22 47 C22 47 34 35.5 34 26.8 C34 20.2 28.6 15 22 15 Z"
          fill={`url(#${uid}-pin)`}
        />
        <circle cx="22" cy="26.2" r="4.6" fill="#23167C" />
        <g transform="translate(46, 20) rotate(-30)">
          <path
            d="M-12 0 L-6 -1.8 L-0.5 -11.5 L3.2 -11.5 L1 -1.8 L9 -1.5 L11.5 -4.8 L13.5 -4.8 L12.2 0 L13.5 4.8 L11.5 4.8 L9 1.5 L1 1.8 L3.2 11.5 L-0.5 11.5 L-6 1.8 Z"
            fill="#FFFFFF"
          />
        </g>
      </g>
      {isWhite && (
        <rect
          x="3.5"
          y="3.5"
          width="57"
          height="57"
          rx="15.5"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
}

/**
 * Approved SmartTrip Master Brand Wordmark & Logo Component
 * Single source of truth across Header, Dashboard, Footer, Auth, Booking, Voucher & Checkout.
 * Supports 'default' | 'light' | 'dark' | 'hero' | 'white' | 'checkout' | 'icon-only' variants.
 */
export default function BrandLogo({
  variant = 'default',
  size = 'md',
  to = '/dashboard',
  className = '',
  subtitle = '',
  onClick,
}) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const isLightOnDarkSurface =
    variant === 'hero' || variant === 'white' || variant === 'checkout' || variant === 'dark';

  const sizeConfig = {
    sm: {
      wordmarkHeight: 'h-7 w-auto',
      symbol: 'w-7 h-7',
      sub: 'text-[9.5px]',
    },
    md: {
      wordmarkHeight: 'h-8 sm:h-9 w-auto',
      symbol: 'w-8 h-8',
      sub: 'text-[10px]',
    },
    lg: {
      wordmarkHeight: 'h-10 sm:h-12 w-auto',
      symbol: 'w-10 h-10',
      sub: 'text-xs',
    },
  }[size] || {
    wordmarkHeight: 'h-8 sm:h-9 w-auto',
    symbol: 'w-8 h-8',
    sub: 'text-[10px]',
  };

  const smartFillClass = isLightOnDarkSurface
    ? 'fill-[#F8FAFC]'
    : variant === 'light'
      ? 'fill-[#042163]'
      : 'fill-[#042163] dark:fill-[#F8FAFC] transition-colors';

  const content =
    variant === 'icon-only' ? (
      <div className={`inline-flex items-center shrink-0 group select-none ${className}`}>
        <div className="transition-transform duration-200 group-hover:scale-105 shrink-0 flex items-center justify-center">
          <BrandSymbol className={sizeConfig.symbol} isWhite={isLightOnDarkSurface} />
        </div>
      </div>
    ) : (
      <div className={`inline-flex flex-col shrink-0 group select-none ${className}`}>
        <svg
          viewBox="0 0 448 118"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`${sizeConfig.wordmarkHeight} transition-transform duration-200 group-hover:scale-[1.02] block`}
          data-brand="smarttrip-wordmark"
          role="img"
          aria-label="SmartTrip"
        >
          <defs>
            <linearGradient id={`${uid}-pill`} x1="246" y1="98" x2="432" y2="10" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6B00F5" />
              <stop offset="48%" stopColor="#3B19DF" />
              <stop offset="100%" stopColor="#0258FF" />
            </linearGradient>
            <linearGradient id={`${uid}-swoosh`} x1="34" y1="102" x2="195" y2="92" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={isLightOnDarkSurface ? '#38BDF8' : '#00B4FF'} />
              <stop offset="55%" stopColor={isLightOnDarkSurface ? '#0EA5E9' : '#0066FF'} />
              <stop offset="100%" stopColor={isLightOnDarkSurface ? '#0284C7' : '#043DB5'} />
            </linearGradient>
            <linearGradient id={`${uid}-cyan`} x1="286" y1="107" x2="434" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#06B6D4" />
              <stop offset="55%" stopColor="#00D2FF" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
            <linearGradient id={`${uid}-pin`} x1="345" y1="14.5" x2="345" y2="42.2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFB217" />
              <stop offset="100%" stopColor="#FF8600" />
            </linearGradient>
            <clipPath id={`${uid}-clip`}>
              <path d="M277 15 L418 4 C434 3 442 14 438 30 L426 82 C422 98 411 108 393 108 L259 105 C243 104 236 94 240 78 L252 33 C255 21 264 16 277 15 Z" />
            </clipPath>
          </defs>

          {/* Heavy Italic "Smart" Wordmark with Signature Navigation Cursor Inside "a" */}
          <g transform="translate(8, 2)">
            <g transform="matrix(1, 0, -0.19, 1, 12, 0)" className={smartFillClass}>
              <path d="M47.8 23.8 C42.8 20.4 35.8 18.4 28.0 18.4 C15.2 18.4 6.8 25.4 6.8 35.2 C6.8 43.8 13.0 48.4 23.6 51.3 L29.2 52.8 C34.5 54.3 37.0 56.2 37.0 59.3 C37.0 63.0 32.8 65.4 26.6 65.4 C19.4 65.4 13.9 62.8 9.2 58.8 L2.0 68.3 C8.4 74.1 17.2 77.2 27.0 77.2 C41.4 77.2 50.8 70.1 50.8 58.8 C50.8 49.8 44.8 45.1 33.6 42.1 L28.0 40.6 C22.6 39.1 20.5 37.2 20.5 34.4 C20.5 31.2 24.0 29.2 29.2 29.2 C35.0 29.2 39.4 31.1 43.0 34.0 Z" />
              <path d="M54.0 35.2 L66.2 35.2 L66.2 40.3 C69.2 36.1 74.2 33.9 80.4 33.9 C86.8 33.9 91.8 36.8 94.4 41.7 C97.9 36.7 103.5 33.9 110.0 33.9 C120.0 33.9 126.4 40.6 126.4 51.9 L126.4 76.0 L113.2 76.0 L113.2 54.2 C113.2 48.0 109.8 44.8 105.0 44.8 C99.8 44.8 96.6 48.6 96.6 54.9 L96.6 76.0 L83.6 76.0 L83.6 54.2 C83.6 48.0 80.2 44.8 75.4 44.8 C70.2 44.8 66.8 48.6 66.8 54.9 L66.8 76.0 L54.0 76.0 Z" />
              <path d="M151.8 33.9 C144.0 33.9 137.8 36.4 133.8 39.6 L139.0 48.4 C142.2 45.8 146.4 44.2 150.8 44.2 C156.2 44.2 159.4 46.5 159.4 50.8 L159.4 51.9 L149.6 51.9 C137.4 51.9 130.8 57.3 130.8 65.6 C130.8 71.8 135.6 76.0 143.2 76.0 L145.6 76.0 L148.8 66.2 C145.3 66.2 143.4 64.7 143.4 62.4 C143.4 59.8 145.7 58.2 150.4 58.2 L159.4 58.2 L159.4 76.0 L172.0 76.0 L172.0 51.1 C172.0 39.4 164.6 33.9 151.8 33.9 Z" />
              <path d="M177.2 35.2 L189.6 35.2 L189.6 41.8 C192.4 36.4 197.2 33.9 203.0 33.9 C204.8 33.9 206.4 34.3 207.7 34.8 L204.8 46.6 C203.2 46.0 201.5 45.6 199.6 45.6 C193.6 45.6 190.4 49.8 190.4 57.2 L190.4 76.0 L177.2 76.0 Z" />
              <path d="M210.4 23.0 L223.2 19.6 L223.2 35.2 L232.2 35.2 L232.2 45.2 L223.2 45.2 L223.2 60.4 C223.2 64.0 225.1 65.6 228.6 65.6 C230.3 65.6 231.9 65.2 233.1 64.6 L234.4 74.2 C231.5 75.5 227.9 76.2 224.0 76.2 C214.4 76.2 210.4 70.9 210.4 61.0 L210.4 45.2 L204.2 45.2 L204.2 35.2 L210.4 35.2 Z" />
            </g>
            <path d="M147.2 57.2 L140.0 76.6 L148.5 71.9 L156.8 75.6 Z" fill="#FF9604" />
          </g>

          {/* Tapered Cyan-Blue Lower Curve Under "Smart" */}
          <path d="M34 102 C80 85 145 82 195 92 C145 88 84 93 34 102 Z" fill={`url(#${uid}-swoosh)`} />

          {/* Tilted Purple-to-Electric-Blue "Trip" Badge with Cyan Corner, Orange Pin & Airplane */}
          <g transform="translate(8, 2)">
            <g clipPath={`url(#${uid}-clip)`}>
              <rect x="234" y="-6" width="214" height="122" fill={`url(#${uid}-pill)`} />
              <path d="M262 106 C348 106 395 96 432 34 L444 112 L262 112 Z" fill="#007BFF" fillOpacity="0.88" />
              <path d="M286 107 C364 106 404 94 434 46 L440 112 L286 112 Z" fill={`url(#${uid}-cyan)`} />
              <path d="M254 101 C344 101 392 90 430 28 L422 -10 L234 -2 Z" fill={`url(#${uid}-pill)`} />

              <g transform="matrix(1, 0, -0.19, 1, 272, 0)" fill="#FFFFFF">
                <path d="M3.0 27.6 L48.8 27.6 L46.4 39.0 L30.8 39.0 L23.6 79.4 L10.2 79.4 L17.4 39.0 L0.8 39.0 Z" />
                <path d="M44.2 41.6 L56.6 41.6 L56.6 48.2 C59.6 42.9 64.4 40.4 70.2 40.4 C72.0 40.4 73.7 40.8 75.0 41.4 L72.0 52.9 C70.5 52.3 68.7 52.0 66.8 52.0 C60.7 52.0 57.3 56.1 57.3 63.6 L57.3 79.4 L44.2 79.4 Z" />
                <path d="M78.6 41.6 L92.0 41.6 L92.0 79.4 L78.6 79.4 Z" />
                <path d="M100.6 41.6 L113.0 41.6 L113.0 46.5 C116.0 42.2 121.0 40.0 127.4 40.0 C138.2 40.0 146.0 48.1 146.0 60.5 C146.0 72.9 138.2 80.6 127.0 80.6 C121.0 80.6 116.3 78.4 113.6 74.3 L113.6 92.2 L100.6 92.2 Z M123.0 51.0 C117.1 51.0 113.2 54.9 113.2 60.5 C113.2 66.1 117.1 70.0 123.0 70.0 C128.9 70.0 132.6 66.1 132.6 60.5 C132.6 54.9 128.9 51.0 123.0 51.0 Z" />
              </g>

              <path
                d="M356 35 C370 37 386 35 397 26"
                stroke="rgba(255,255,255,0.44)"
                strokeWidth="1.35"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M345 14.5 C339.1 14.5 334.4 19.2 334.4 25.0 C334.4 32.5 345 42.2 345 42.2 C345 42.2 355.6 32.5 355.6 25.0 C355.6 19.2 350.9 14.5 345 14.5 Z"
                fill={`url(#${uid}-pin)`}
              />
              <circle cx="345" cy="24.5" r="3.9" fill="#22177A" />
              <g transform="translate(406, 21) rotate(-25)">
                <path
                  d="M-14 0 L-7 -1.9 L-0.8 -12.6 L3.2 -12.6 L0.8 -1.9 L10 -1.6 L13.2 -5.2 L15.5 -5.2 L13.8 0 L15.5 5.2 L13.2 5.2 L10 1.6 L0.8 1.9 L3.2 12.6 L-0.8 12.6 L-7 1.9 Z"
                  fill="#FFFFFF"
                />
              </g>
            </g>
          </g>
        </svg>

        {subtitle && (
          <span
            className={`${sizeConfig.sub} font-bold uppercase tracking-widest mt-1 pl-0.5 ${
              isLightOnDarkSurface ? 'text-sky-200/85' : 'text-muted'
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    );

  if (!to) {
    return (
      <div onClick={onClick} className={`${onClick ? 'cursor-pointer' : ''} inline-flex items-center`}>
        {content}
      </div>
    );
  }

  return (
    <Link
      to={to}
      onClick={onClick}
      className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
    >
      {content}
    </Link>
  );
}
