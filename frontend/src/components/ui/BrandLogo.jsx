import React from 'react';
import { Link } from 'react-router-dom';

/**
 * SmartTrip Brand Symbol
 * Precision vector icon featuring an aerodynamic ascending travel craft
 * seamlessly interwoven with an orbital journey arc and waypoint beacon.
 */
export function BrandSymbol({ className = "w-6 h-6", isWhite = false }) {
  const gradientId = React.useId();

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Primary Flight Gradient (Deep Sapphire to Sky Blue) */}
        <linearGradient
          id={`${gradientId}-wing-starboard`}
          x1="17"
          y1="18"
          x2="27"
          y2="5"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={isWhite ? "#ffffff" : "#1e40af"} />
          <stop offset="0.6" stopColor={isWhite ? "#f0f9ff" : "#2563eb"} />
          <stop offset="1" stopColor={isWhite ? "#e0f2fe" : "#3b82f6"} />
        </linearGradient>

        {/* Port Wing Gradient (Bright Aero Cyan Highlight) */}
        <linearGradient
          id={`${gradientId}-wing-port`}
          x1="12"
          y1="14"
          x2="27"
          y2="5"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={isWhite ? "#e0f2fe" : "#0284c7"} />
          <stop offset="1" stopColor={isWhite ? "#ffffff" : "#38bdf8"} />
        </linearGradient>

        {/* Orbital Journey Path Gradient */}
        <linearGradient
          id={`${gradientId}-orbit`}
          x1="5"
          y1="26"
          x2="27"
          y2="10"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={isWhite ? "#93c5fd" : "#3b82f6"} />
          <stop offset="0.5" stopColor={isWhite ? "#bae6fd" : "#0284c7"} />
          <stop offset="1" stopColor={isWhite ? "#ffffff" : "#06b6d4"} />
        </linearGradient>

        {/* Emblem Background Gradient */}
        <linearGradient
          id={`${gradientId}-shield`}
          x1="0"
          y1="0"
          x2="32"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={isWhite ? "rgba(255, 255, 255, 0.22)" : "#eff6ff"} />
          <stop offset="1" stopColor={isWhite ? "rgba(255, 255, 255, 0.08)" : "#e0f2fe"} />
        </linearGradient>
      </defs>

      {/* Protective Emblem Container */}
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8.5"
        fill={`url(#${gradientId}-shield)`}
        stroke={isWhite ? "rgba(255, 255, 255, 0.4)" : "#bfdbfe"}
        strokeWidth="1.25"
      />

      {/* Orbital Journey Arc (Flight Trajectory sweeping from Origin) */}
      <path
        d="M6.5 23.5 C9 26.5 15.5 25 18 20 C20 16 22 13 26 10.5"
        stroke={`url(#${gradientId}-orbit)`}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Secondary Dynamic Airflow Dash */}
      <path
        d="M10 18.5 C12 16 14.5 14.5 18 13.5"
        stroke={isWhite ? "rgba(255,255,255,0.6)" : "rgba(14, 165, 233, 0.55)"}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="1 2.5"
      />

      {/* Waypoint Beacon Pulse Ring */}
      <circle
        cx="6.5"
        cy="23.5"
        r="4"
        stroke={isWhite ? "rgba(255,255,255,0.4)" : "rgba(37, 99, 235, 0.3)"}
        strokeWidth="1"
      />

      {/* Waypoint Origin Core Dot */}
      <circle
        cx="6.5"
        cy="23.5"
        r="2"
        fill={isWhite ? "#ffffff" : "#2563eb"}
      />

      {/* Supersonic Flight Delta — Port Wing (Top Facet) */}
      <path
        d="M26.5 5.5 L12.5 12 L17.5 15.5 Z"
        fill={`url(#${gradientId}-wing-port)`}
      />

      {/* Supersonic Flight Delta — Starboard Wing (Fuselage & Keel) */}
      <path
        d="M26.5 5.5 L17.5 15.5 L20.5 20.5 Z"
        fill={`url(#${gradientId}-wing-starboard)`}
      />

      {/* Central Keel Seam Line for crisp 3D aerodynamic definition */}
      <path
        d="M26.5 5.5 L17.5 15.5"
        stroke={isWhite ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.5)"}
        strokeWidth="0.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * SmartTrip Brand Logo Component
 * Polished, recognizable travel-tech brand identity across Navbar, Auth, Review, and Footer.
 */
export default function BrandLogo({
  variant = 'default', // 'default' | 'hero' | 'white' | 'icon-only'
  size = 'md', // 'sm' | 'md' | 'lg'
  to = '/dashboard',
  className = '',
  onClick,
}) {
  const isWhite = variant === 'hero' || variant === 'white';

  const sizeClasses = {
    sm: {
      symbol: 'w-5 h-5',
      text: 'text-base',
      badge: 'p-1',
      dot: 'w-1.5 h-1.5',
    },
    md: {
      symbol: 'w-6 h-6',
      text: 'text-lg',
      badge: 'p-1.5',
      dot: 'w-1.5 h-1.5',
    },
    lg: {
      symbol: 'w-8 h-8',
      text: 'text-2xl',
      badge: 'p-2',
      dot: 'w-2 h-2',
    },
  }[size] || {
    symbol: 'w-6 h-6',
    text: 'text-lg',
    badge: 'p-1.5',
    dot: 'w-1.5 h-1.5',
  };

  const content = (
    <div className={`inline-flex items-center gap-2.5 shrink-0 group select-none ${className}`}>
      {/* Brand Icon Shield */}
      <div
        className={`rounded-xl transition-all duration-300 shadow-xs flex items-center justify-center transform group-hover:scale-105 ${
          sizeClasses.badge
        } ${
          isWhite
            ? 'bg-white/20 group-hover:bg-white/30 backdrop-blur-md shadow-inner'
            : 'bg-gradient-to-br from-brand-50 to-sky-100/70 dark:from-brand-950/80 dark:to-slate-900 border border-brand-200/50 dark:border-brand-800/40 group-hover:border-brand-300'
        }`}
      >
        <BrandSymbol className={sizeClasses.symbol} isWhite={isWhite} />
      </div>

      {/* Brand Wordmark */}
      {variant !== 'icon-only' && (
        <span
          className={`font-black tracking-tight font-heading leading-none transition-colors flex items-baseline ${
            sizeClasses.text
          } ${isWhite ? 'text-white' : 'text-slate-900 dark:text-white'}`}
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
            className={`rounded-full ml-1 inline-block animate-pulse ${sizeClasses.dot} ${
              isWhite ? 'bg-sky-300' : 'bg-brand-500'
            }`}
          />
        </span>
      )}
    </div>
  );

  if (!to) {
    return (
      <div onClick={onClick} className="cursor-pointer inline-flex">
        {content}
      </div>
    );
  }

  return (
    <Link to={to} onClick={onClick} className="inline-flex focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg">
      {content}
    </Link>
  );
}
