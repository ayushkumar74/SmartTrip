import React, { useState, useEffect } from 'react';
import { Plane } from 'lucide-react';

const AIRLINE_NAME_MAP = {
  'INDIGO': '6E',
  'AIR INDIA': 'AI',
  'AIR INDIA EXPRESS': 'IX',
  'ALLIANCE AIR': '9I',
  'SPICEJET': 'SG',
  'VISTARA': 'AI',
  'AKASA AIR': 'QP',
  'AKASA': 'QP',
  'EMIRATES': 'EK',
  'BRITISH AIRWAYS': 'BA',
  'SINGAPORE AIRLINES': 'SQ',
  'QATAR AIRWAYS': 'QR',
  'LUFTHANSA': 'LH',
};

const CARRIER_COLORS = {
  'AI': 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/50',
  'IX': 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/50',
  '6E': 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50',
  'SG': 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50',
  'QP': 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/50',
  '9I': 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/50',
  'EK': 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/50',
  'BA': 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50',
  'SQ': 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300 dark:border-yellow-800/50',
  'QR': 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50',
  'LH': 'bg-yellow-50 text-yellow-900 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300 dark:border-yellow-800/50',
};

const KNOWN_LOCAL_CARRIERS = new Set([
  'AI', '6E', 'SG', 'QP', 'EK', 'BA', 'SQ', 'QR', 'LH'
]);

export default function AirlineLogo({ logoUrl, airlineCode, airlineName, className = '' }) {
  // Normalize code and map legacy Vistara (UK) to merged Air India (AI)
  let code = String(airlineCode || '').trim().toUpperCase();
  if (code === 'UK') code = 'AI';
  if (!code && airlineName) {
    const cleanName = String(airlineName).trim().toUpperCase();
    code = AIRLINE_NAME_MAP[cleanName] || '';
  }

  // Priority cascade:
  // 1. Explicit valid logoUrl if provided and external
  // 2. Verified local asset `/images/airlines/${code}.png` if in verified local list
  // 3. Crisp carrier-branded vector badge (e.g. IX, 9I, or neutral emblem)
  const getInitialCandidates = () => {
    const list = [];
    if (logoUrl && typeof logoUrl === 'string' && logoUrl.trim() && !logoUrl.includes('/airlines/')) {
      list.push(logoUrl.trim());
    }
    if (code && KNOWN_LOCAL_CARRIERS.has(code)) {
      list.push(`/images/airlines/${code}.png`);
    }
    return list;
  };

  const [candidateIndex, setCandidateIndex] = useState(0);
  const candidates = getInitialCandidates();

  useEffect(() => {
    setCandidateIndex(0);
  }, [logoUrl, code]);

  const displayName = code === 'AI' && String(airlineName || '').trim().toUpperCase() === 'VISTARA'
    ? 'Air India'
    : (airlineName || code || 'Airline');
  const colorScheme = CARRIER_COLORS[code] || 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';

  const currentSrc = candidates[candidateIndex];

  if (currentSrc) {
    return (
      <img
        src={currentSrc}
        alt={`${displayName} logo`}
        loading="lazy"
        onError={() => setCandidateIndex((prev) => prev + 1)}
        className={`object-contain rounded-xl shrink-0 shadow-xs border border-theme-border p-1 bg-white dark:bg-slate-100 ${className || 'w-10 h-10'}`}
        title={displayName}
      />
    );
  }

  // Custom crisp emblem for Air India Express (IX) and Alliance Air (9I)
  if (code === 'IX') {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl border border-orange-300/70 dark:border-orange-700/60 bg-gradient-to-br from-orange-500 to-rose-600 text-white shadow-xs shrink-0 select-none ${className || 'w-10 h-10'}`}
        title={displayName}
        aria-label={`${displayName} logo`}
      >
        <span className="text-[11px] font-black tracking-tighter leading-none">IX</span>
        <span className="text-[7px] font-bold uppercase tracking-wider opacity-90 leading-none mt-0.5">EXP</span>
      </div>
    );
  }

  if (code === '9I') {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl border border-sky-300/70 dark:border-sky-700/60 bg-gradient-to-br from-sky-600 to-indigo-700 text-white shadow-xs shrink-0 select-none ${className || 'w-10 h-10'}`}
        title={displayName}
        aria-label={`${displayName} logo`}
      >
        <span className="text-[11px] font-black tracking-tighter leading-none">9I</span>
        <span className="text-[7px] font-bold uppercase tracking-wider opacity-90 leading-none mt-0.5">AIR</span>
      </div>
    );
  }

  // Graceful neutral emblem with carrier branding and aircraft symbol
  return (
    <div
      className={`flex flex-col items-center justify-center font-black rounded-xl border shadow-sm shrink-0 select-none transition-all ${colorScheme} ${className || 'w-10 h-10'}`}
      title={displayName}
      aria-label={`${displayName} emblem`}
    >
      <Plane className="w-3.5 h-3.5 opacity-80 mb-0.5" />
      <span className="text-[10px] tracking-tight leading-none uppercase font-black">
        {code ? code.slice(0, 3) : '✈️'}
      </span>
    </div>
  );
}
