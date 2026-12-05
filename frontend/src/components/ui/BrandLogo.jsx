import React from 'react';
import { Link } from 'react-router-dom';

/**
 * SmartTrip Brand Symbol
 * Geometric travel-tech mark combining a destination beacon, curved flight route,
 * and ascending aircraft delta silhouette, engineered for crisp scaling from 16px to 64px.
 */
export function BrandSymbol({ className = 'w-6 h-6', isWhite = false }) {
  const uid = React.useId();

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={isWhite ? '#ffffff' : '#2563eb'} stopOpacity={isWhite ? '0.24' : '1'} />
          <stop offset="0.55" stopColor={isWhite ? '#e0f2fe' : '#1d4ed8'} stopOpacity={isWhite ? '0.16' : '1'} />
          <stop offset="1" stopColor={isWhite ? '#bae6fd' : '#0284c7'} stopOpacity={isWhite ? '0.12' : '1'} />
        </linearGradient>
        <linearGradient id={`${uid}-arc`} x1="6" y1="25" x2="24" y2="9" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={isWhite ? '#bae6fd' : '#7dd3fc'} />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
      </defs>

      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8.5"
        fill={`url(#${uid}-bg)`}
        stroke={isWhite ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.2)'}
        strokeWidth="1.15"
      />

      {/* Smart route trajectory arc */}
      <path
        d="M7.5 23.5C11.5 23.5 14.2 19.5 16.5 15.8"
        stroke={`url(#${uid}-arc)`}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeDasharray="2 3"
      />

      {/* Origin destination pin / beacon */}
      <circle
        cx="7.5"
        cy="23.5"
        r="4"
        stroke={isWhite ? 'rgba(255,255,255,0.45)' : 'rgba(125,211,252,0.5)'}
        strokeWidth="1"
      />
      <circle
        cx="7.5"
        cy="23.5"
        r="2.2"
        fill={isWhite ? '#ffffff' : '#38bdf8'}
      />

      {/* Geometric ascending aircraft silhouette */}
      <path
        d="M25.6 6.8L10.2 12.2L14.8 14.9L14.3 20.6L17.9 17.1L22.2 19.7L25.6 6.8Z"
        fill="#ffffff"
      />
      <path
        d="M25.6 6.8L14.8 14.9L17.9 17.1L25.6 6.8Z"
        fill={isWhite ? 'rgba(186,230,253,0.92)' : '#bae6fd'}
      />
    </svg>
  );
}

/**
 * SmartTrip Primary Logo & Wordmark
 * Supports 'default' | 'hero' | 'white' | 'icon-only' variants across light & dark surfaces.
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

  const content = (
    <div className={`inline-flex items-center gap-2.5 shrink-0 group select-none ${className}`}>
      <div className="transition-transform duration-200 group-hover:scale-105 shrink-0 flex items-center justify-center">
        <BrandSymbol className={sizeClasses.symbol} isWhite={isWhite} />
      </div>

      {variant !== 'icon-only' && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-black tracking-tight font-heading leading-none transition-colors flex items-baseline ${
              sizeClasses.text
            } ${isWhite ? 'text-white' : 'text-primary'}`}
          >
            <span>Smart</span>
            <span
              className={`font-extrabold ml-0.5 ${
                isWhite
                  ? 'text-sky-200'
                  : 'text-transparent bg-clip-text bg-gradient-to-r from-brand-600 via-brand-500 to-sky-500 dark:from-brand-400 dark:to-sky-300'
              }`}
            >
              Trip
            </span>
            <span
              className={`rounded-full ml-1 inline-block ${sizeClasses.dot} ${
                isWhite ? 'bg-sky-300' : 'bg-brand-500 dark:bg-brand-400'
              }`}
            />
          </span>
          {subtitle && (
            <span className={`${sizeClasses.sub} font-bold uppercase tracking-widest mt-0.5 ${isWhite ? 'text-sky-200/80' : 'text-muted'}`}>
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
