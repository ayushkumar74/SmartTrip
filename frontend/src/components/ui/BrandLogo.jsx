import React from 'react';
import { Link } from 'react-router-dom';

/**
 * SmartTrip Master S+T Monogram Symbol
 * Original geometric monogram interleaving an architectural "T" horizon spine
 * with a continuous "S" connected-route ribbon and origin/destination nodes.
 */
export function BrandSymbol({ className = 'w-8 h-8', isWhite = false, theme = 'auto' }) {
  const uid = React.useId();
  const isLightBackdropBadge = theme === 'dark';

  const bgStart = isWhite ? '#ffffff' : isLightBackdropBadge ? '#3b82f6' : '#1e3a8a';
  const bgMid = isWhite ? '#e0f2fe' : isLightBackdropBadge ? '#2563eb' : '#2563eb';
  const bgEnd = isWhite ? '#bae6fd' : isLightBackdropBadge ? '#0ea5e9' : '#0284c7';

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      data-brand="smarttrip-st-monogram"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={bgStart} stopOpacity={isWhite ? '0.26' : '1'} />
          <stop offset="0.58" stopColor={bgMid} stopOpacity={isWhite ? '0.16' : '1'} />
          <stop offset="1" stopColor={bgEnd} stopOpacity={isWhite ? '0.1' : '1'} />
        </linearGradient>
        <linearGradient id={`${uid}-tbeam`} x1="7" y1="8.75" x2="23" y2="24.5" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={isWhite ? '#e0f2fe' : '#7dd3fc'} />
          <stop offset="1" stopColor={isWhite ? '#bae6fd' : '#93c5fd'} />
        </linearGradient>
      </defs>

      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8"
        fill={`url(#${uid}-bg)`}
        stroke={isWhite ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.22)'}
        strokeWidth="1.15"
      />

      {/* Architectural "T" Horizon Beam & Vertical Spine */}
      <path
        d="M7.2 8.75H22.2"
        stroke={`url(#${uid}-tbeam)`}
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        d="M16 8.75V24.5"
        stroke={`url(#${uid}-tbeam)`}
        strokeWidth="3.1"
        strokeLinecap="round"
      />

      {/* Connected-Route "S" Monogram Ribbon */}
      <path
        d="M22.2 12.1H12.8C10.4 12.1 9.2 13.2 9.2 14.7C9.2 16.2 10.6 17.1 13.1 17.1H18.9C21.4 17.1 22.8 18.2 22.8 19.9C22.8 21.8 21.3 23.1 18.5 23.1H10"
        stroke="#ffffff"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Origin & Destination Route Terminals */}
      <circle
        cx="8.6"
        cy="23.1"
        r="1.9"
        fill={isWhite ? '#e0f2fe' : '#bae6fd'}
        stroke={isWhite ? '#ffffff' : '#1e40af'}
        strokeWidth="0.9"
      />
      <circle
        cx="24.3"
        cy="8.75"
        r="2.2"
        fill={isWhite ? '#ffffff' : '#38bdf8'}
        stroke="#ffffff"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/**
 * SmartTrip Primary Logo & Horizontal Wordmark
 * Supports 'default' | 'light' | 'dark' | 'hero' | 'white' | 'icon-only' variants.
 */
export default function BrandLogo({
  variant = 'default',
  size = 'md',
  to = '/dashboard',
  className = '',
  subtitle = '',
  onClick,
}) {
  const isWhite = variant === 'hero' || variant === 'white';
  const symbolTheme = variant === 'dark' ? 'dark' : variant === 'light' ? 'light' : 'auto';

  const sizeClasses = {
    sm: {
      symbol: 'w-7 h-7',
      text: 'text-base',
      sub: 'text-[10px]',
      dot: 'w-1.5 h-1.5',
    },
    md: {
      symbol: 'w-8 h-8',
      text: 'text-lg',
      sub: 'text-[10px]',
      dot: 'w-1.5 h-1.5',
    },
    lg: {
      symbol: 'w-10 h-10',
      text: 'text-2xl',
      sub: 'text-xs',
      dot: 'w-2 h-2',
    },
  }[size] || {
    symbol: 'w-8 h-8',
    text: 'text-lg',
    sub: 'text-[10px]',
    dot: 'w-1.5 h-1.5',
  };

  const smartTextClass = isWhite
    ? 'text-white'
    : variant === 'dark'
      ? 'text-slate-100'
      : variant === 'light'
        ? 'text-slate-900'
        : 'text-primary';

  const content = (
    <div className={`inline-flex items-center gap-2.5 shrink-0 group select-none ${className}`}>
      <div className="transition-transform duration-200 group-hover:scale-105 shrink-0 flex items-center justify-center">
        <BrandSymbol className={sizeClasses.symbol} isWhite={isWhite} theme={symbolTheme} />
      </div>

      {variant !== 'icon-only' && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-black tracking-tight font-heading leading-none transition-colors flex items-baseline ${sizeClasses.text} ${smartTextClass}`}
          >
            <span>Smart</span>
            <span
              className={`font-extrabold ml-0.5 ${
                isWhite
                  ? 'text-sky-200'
                  : variant === 'dark'
                    ? 'text-sky-400'
                    : 'text-transparent bg-clip-text bg-gradient-to-r from-brand-700 via-brand-500 to-sky-500 dark:from-brand-400 dark:to-sky-300'
              }`}
            >
              Trip
            </span>
            <span
              className={`rounded-full ml-1 inline-block ${sizeClasses.dot} ${
                isWhite ? 'bg-sky-300' : 'bg-sky-500 dark:bg-sky-400'
              }`}
            />
          </span>
          {subtitle && (
            <span
              className={`${sizeClasses.sub} font-bold uppercase tracking-widest mt-0.5 ${
                isWhite ? 'text-sky-200/80' : variant === 'dark' ? 'text-slate-400' : 'text-muted'
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (!to) {
    return (
      <div onClick={onClick} className={`${onClick ? 'cursor-pointer' : ''} inline-flex`}>
        {content}
      </div>
    );
  }

  return (
    <Link
      to={to}
      onClick={onClick}
      className="inline-flex focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
    >
      {content}
    </Link>
  );
}
