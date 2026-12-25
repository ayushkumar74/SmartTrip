import React, { useMemo, useState } from 'react';
import {
  Check,
  Info,
  Users,
  X,
  Armchair,
  Sparkles,
  ShieldAlert,
  Plane,
} from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import {
  AIRCRAFT_CABIN_CONFIG,
  ROW_CONFIG_MAP,
  OCCUPIED_SEATS,
  UNAVAILABLE_SEATS,
  seatPriceFor,
  getSeatType,
  getSeatCategory,
  computeSeatPricingBreakdown,
} from '../../utils/seatMapConfig';

function AircraftNoseSection({ cockpitLabel }) {
  return (
    <div className="relative mx-auto w-[68%] select-none">
      <svg
        viewBox="0 0 340 164"
        className="w-full block overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="smarttrip-fuselage-nose" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.07" />
            <stop offset="16%" stopColor="currentColor" stopOpacity="0.01" />
            <stop offset="50%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="84%" stopColor="currentColor" stopOpacity="0.01" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.07" />
          </linearGradient>
        </defs>

        {/* Seamless aerodynamic nose fill merging directly into cabin barrel at y=164 */}
        <path
          d="M 1.5 164 C 2 104, 30 56, 78 26 C 112 9, 143 4, 170 4 C 197 4, 228 9, 262 26 C 310 56, 338 104, 338.5 164 Z"
          className="fill-surface"
        />
        <path
          d="M 1.5 164 C 2 104, 30 56, 78 26 C 112 9, 143 4, 170 4 C 197 4, 228 9, 262 26 C 310 56, 338 104, 338.5 164 Z"
          fill="url(#smarttrip-fuselage-nose)"
          className="text-slate-900 dark:text-slate-100"
        />

        {/* Continuous outer fuselage wall outline (open at bottom to connect seamlessly with barrel) */}
        <path
          d="M 1.5 164 C 2 104, 30 56, 78 26 C 112 9, 143 4, 170 4 C 197 4, 228 9, 262 26 C 310 56, 338 104, 338.5 164"
          fill="none"
          className="stroke-slate-300 dark:stroke-slate-600"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Subtle inner fuselage structural line */}
        <path
          d="M 9 164 C 11 110, 38 64, 84 34 C 115 16, 144 11, 170 11 C 196 11, 225 16, 256 34 C 302 64, 329 110, 331 164"
          fill="none"
          className="stroke-slate-200/80 dark:stroke-slate-700/60"
          strokeWidth="1"
        />

        {/* Weather radar radome seam */}
        <path
          d="M 112 31 Q 170 22 228 31"
          fill="none"
          className="stroke-slate-300/80 dark:stroke-slate-600/70"
          strokeWidth="1.25"
          strokeDasharray="4 3"
        />

        {/* 4-pane Airbus A320 cockpit wrap-around windshield */}
        <path
          d="M 105 68 L 166 51 L 166 79 L 95 88 Z"
          className="fill-slate-800 dark:fill-slate-950 stroke-slate-500 dark:stroke-slate-600"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M 235 68 L 174 51 L 174 79 L 245 88 Z"
          className="fill-slate-800 dark:fill-slate-950 stroke-slate-500 dark:stroke-slate-600"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M 79 87 L 100 70 L 91 89 L 71 102 Z"
          className="fill-slate-700 dark:fill-slate-900 stroke-slate-500 dark:stroke-slate-600"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M 261 87 L 240 70 L 249 89 L 269 102 Z"
          className="fill-slate-700 dark:fill-slate-900 stroke-slate-500 dark:stroke-slate-600"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {/* Subtle sky reflection across flight deck windshields */}
        <path d="M 112 70 L 159 58" stroke="#38bdf8" strokeWidth="1.6" strokeOpacity="0.65" strokeLinecap="round" />
        <path d="M 228 70 L 181 58" stroke="#38bdf8" strokeWidth="1.6" strokeOpacity="0.65" strokeLinecap="round" />

        {/* Cockpit bulkhead divider inside nose neck */}
        <path
          d="M 40 129 Q 170 119 300 129"
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-700"
          strokeWidth="1.25"
        />
      </svg>

      {/* Cockpit label nested naturally inside the forward fuselage neck */}
      <div className="absolute inset-x-3 bottom-1.5 flex items-center justify-center gap-1.5 text-[8px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-muted">
        <Plane className="w-3 h-3 text-accent shrink-0" />
        <span className="truncate">{cockpitLabel}</span>
      </div>
    </div>
  );
}

function AircraftWing({ side = 'left' }) {
  const isLeft = side === 'left';
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-[32%] bottom-[21%] w-[20.5%] z-0 ${
        isLeft ? '-left-[19.2%]' : '-right-[19.2%]'
      }`}
    >
      <svg
        viewBox="0 0 120 360"
        preserveAspectRatio="none"
        className={`w-full h-full drop-shadow-xs ${isLeft ? '' : '-scale-x-100'}`}
      >
        {/* Underwing turbofan engine nacelle peeking from swept leading edge */}
        <path
          d="M 76 74 C 65 74, 60 84, 60 98 L 60 150 C 60 159, 68 164, 79 164 L 86 74 Z"
          className="fill-slate-300 dark:fill-slate-700 stroke-slate-400 dark:stroke-slate-600"
          strokeWidth="1.5"
        />
        <ellipse
          cx="73"
          cy="76"
          rx="12"
          ry="4.5"
          className="fill-slate-700 dark:fill-slate-950"
        />

        {/* Swept-back wide main airfoil wing emerging from fuselage belly */}
        <path
          d="M 120 14 L 20 132 C 10 143, 7 152, 7 166 L 5 282 C 5 292, 13 297, 24 290 L 120 248 Z"
          className="fill-slate-200/95 dark:fill-slate-800/95 stroke-slate-300 dark:stroke-slate-600"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Upturned aerodynamic sharklet / winglet tip */}
        <path
          d="M 7 158 L 2 168 L 2 280 L 7 284 Z"
          className="fill-brand-500/80 dark:fill-brand-500/65"
        />

        {/* Leading-edge slat & trailing-edge flap track fairings */}
        <path
          d="M 114 38 L 23 148"
          fill="none"
          className="stroke-slate-300/90 dark:stroke-slate-600/80"
          strokeWidth="1.5"
        />
        <path
          d="M 114 230 L 22 272"
          fill="none"
          className="stroke-slate-300/90 dark:stroke-slate-600/80"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />
        <rect x="46" y="262" width="6" height="22" rx="2.5" className="fill-slate-300 dark:fill-slate-700" />
        <rect x="78" y="248" width="6" height="22" rx="2.5" className="fill-slate-300 dark:fill-slate-700" />
      </svg>
    </div>
  );
}

function AircraftTailSection() {
  return (
    <div className="relative w-full mx-auto select-none">
      <svg viewBox="0 0 500 198" className="w-full block overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="smarttrip-fuselage-tail" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.07" />
            <stop offset="20%" stopColor="currentColor" stopOpacity="0.01" />
            <stop offset="50%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="80%" stopColor="currentColor" stopOpacity="0.01" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.07" />
          </linearGradient>
        </defs>

        {/* Left & Right Swept Horizontal Stabilizers emerging cleanly from aft fuselage */}
        <path
          d="M 176 48 L 32 110 C 23 114, 21 122, 23 132 L 30 154 C 32 160, 39 162, 48 159 L 204 122 Z"
          className="fill-slate-200/95 dark:fill-slate-800/95 stroke-slate-300 dark:stroke-slate-600"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M 324 48 L 468 110 C 477 114, 479 122, 477 132 L 470 154 C 468 160, 461 162, 452 159 L 296 122 Z"
          className="fill-slate-200/95 dark:fill-slate-800/95 stroke-slate-300 dark:stroke-slate-600"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M 46 146 L 190 112" fill="none" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="1.25" strokeDasharray="4 3" />
        <path d="M 454 146 L 310 112" fill="none" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="1.25" strokeDasharray="4 3" />

        {/* Tapered Aft Fuselage (top aligns seamlessly with 68% barrel: x=80..420 out of 500) */}
        <path
          d="M 80 0 L 420 0 C 415 50, 378 112, 318 156 C 287 179, 266 190, 250 190 C 234 190, 213 179, 182 156 C 122 112, 85 50, 80 0 Z"
          className="fill-surface"
        />
        <path
          d="M 80 0 L 420 0 C 415 50, 378 112, 318 156 C 287 179, 266 190, 250 190 C 234 190, 213 179, 182 156 C 122 112, 85 50, 80 0 Z"
          fill="url(#smarttrip-fuselage-tail)"
          className="text-slate-900 dark:text-slate-100"
        />

        {/* Continuous Aft Fuselage Wall Outline (open at top to connect seamlessly with barrel) */}
        <path
          d="M 81 0 C 86 50, 122 112, 182 156 C 213 179, 234 190, 250 190 C 266 190, 287 179, 318 156 C 378 112, 414 50, 419 0"
          fill="none"
          className="stroke-slate-300 dark:stroke-slate-600"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* APU Tail Cone Detail */}
        <path
          d="M 237 182 Q 250 188 263 182"
          fill="none"
          className="stroke-slate-400 dark:stroke-slate-500"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Centered Vertical Tail Fin & Rudder Spine */}
        <path
          d="M 244 52 L 256 52 L 254 178 C 252 184, 248 184, 246 178 Z"
          className="fill-brand-600 dark:fill-brand-500 stroke-brand-700 dark:stroke-brand-400"
          strokeWidth="1.25"
        />
        <path
          d="M 250 60 L 250 174"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default function AircraftSeatMap({
  flightNumber = '',
  fareId = 'saver',
  passengers = [],
  selectedSeats = {},
  activePassengerIndex = 0,
  onSelectPassenger,
  onToggleSeat,
  onRemoveSeat,
  formatCurrency,
  cabinConfig = AIRCRAFT_CABIN_CONFIG,
  occupiedSeats = null,
  unavailableSeats = null,
  loadingSeats = false,
  seatConflictNotice = '',
  onRefreshSeats = null,
}) {
  const { t } = useSettings();
  const [hoveredSeat, setHoveredSeat] = useState(null);

  const occupiedSeatSet = useMemo(() => {
    const base = new Set(OCCUPIED_SEATS);
    if (occupiedSeats) {
      for (const s of occupiedSeats) {
        const clean = String(s || '').trim().toUpperCase();
        if (clean) base.add(clean);
      }
    }
    return base;
  }, [occupiedSeats]);

  const unavailableSeatSet = useMemo(() => {
    const base = new Set(UNAVAILABLE_SEATS);
    if (unavailableSeats) {
      for (const s of unavailableSeats) {
        const clean = String(s || '').trim().toUpperCase();
        if (clean) base.add(clean);
      }
    }
    return base;
  }, [unavailableSeats]);

  const passengerCount = Math.max(1, passengers.length || 1);
  const assignedCount = Object.keys(selectedSeats).filter((k) => Boolean(selectedSeats[k])).length;
  const remainingCount = Math.max(0, passengerCount - assignedCount);

  const pricing = useMemo(
    () => computeSeatPricingBreakdown(selectedSeats, fareId),
    [selectedSeats, fareId]
  );

  const getPassengerName = (p, idx) => {
    if (!p) return `${t('common.passenger')} ${idx + 1}`;
    if (p.name) return p.name;
    const full = `${p.title ? `${p.title} ` : ''}${p.firstName || ''} ${p.lastName || ''}`.trim();
    return full || `${t('common.passenger')} ${idx + 1}`;
  };

  const getSeatPositionLabel = (seatCode) => {
    const type = getSeatType(seatCode).toLowerCase();
    if (type === 'window') return t('addons.seatType.window');
    if (type === 'middle') return t('addons.seatType.middle');
    if (type === 'aisle') return t('addons.seatType.aisle');
    return '';
  };

  const getSeatCategoryLabel = (seatCode) => {
    const rowNum = parseInt(seatCode, 10);
    const matched = ROW_CONFIG_MAP.get(rowNum);
    if (matched?.exit) return t('addons.seatCategory.exit');
    if (matched?.extraLegroom) return t('addons.seatCategory.front');
    if (matched?.tier === 'preferred') return t('addons.seatCategory.preferred');
    if (matched?.tier === 'aft') return t('addons.seatCategory.aft');
    return t('addons.seatCategory.standard');
  };

  const renderSeatButton = (seatCode, rowMeta) => {
    const isOccupied = occupiedSeatSet.has(seatCode);
    const isUnavailable = unavailableSeatSet.has(seatCode);
    const isBlocked = isOccupied || isUnavailable;

    const assignedEntry = Object.entries(selectedSeats).find(([, code]) => code === seatCode);
    const assignedPassengerIdx = assignedEntry ? Number(assignedEntry[0]) : undefined;
    const isSelectedByActive = selectedSeats[activePassengerIndex] === seatCode;
    const isSelectedByOther = assignedPassengerIdx !== undefined && !isSelectedByActive;
    const price = seatPriceFor(seatCode, fareId);
    const positionLabel = getSeatPositionLabel(seatCode);
    const categoryLabel = getSeatCategoryLabel(seatCode);

    const statusLabel = isOccupied
      ? t('addons.seatStatus.occupied')
      : isUnavailable
      ? t('addons.seatStatus.unavailable')
      : isSelectedByActive
      ? t('addons.seatStatus.selectedActive')
      : isSelectedByOther
      ? t('addons.seatStatus.selectedOther')
      : t('addons.seatStatus.available');

    let seatStyle =
      'relative h-9 sm:h-11 w-full rounded-t-[10px] rounded-b-[5px] border-[1.5px] flex flex-col items-center justify-center transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ';

    if (isOccupied) {
      seatStyle +=
        'bg-slate-200/85 dark:bg-slate-800/85 text-slate-400 dark:text-slate-600 border-slate-300 dark:border-slate-700 cursor-not-allowed';
    } else if (isUnavailable) {
      seatStyle +=
        'bg-slate-100/80 dark:bg-slate-900/80 text-slate-400 dark:text-slate-600 border-dashed border-slate-300 dark:border-slate-700 cursor-not-allowed opacity-70';
    } else if (isSelectedByActive) {
      seatStyle +=
        'bg-brand-600 text-white border-brand-700 dark:border-brand-400 shadow-md ring-2 ring-brand-500/40 scale-[1.05] z-10 cursor-pointer';
    } else if (isSelectedByOther) {
      seatStyle +=
        'bg-emerald-600 text-white border-emerald-700 dark:border-emerald-400 shadow-sm z-10 cursor-pointer';
    } else if (rowMeta.exit) {
      seatStyle +=
        'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 hover:border-amber-500 hover:bg-amber-100 dark:hover:bg-amber-900/60 cursor-pointer';
    } else if (rowMeta.extraLegroom) {
      seatStyle +=
        'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700 hover:border-indigo-500 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 cursor-pointer';
    } else if (rowMeta.tier === 'preferred') {
      seatStyle +=
        'bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200 border-sky-200 dark:border-sky-800 hover:border-brand-400 hover:bg-sky-100 dark:hover:bg-sky-900/50 cursor-pointer';
    } else {
      seatStyle +=
        'bg-surface text-primary border-theme-border hover:border-brand-500 hover:bg-brand-50/60 dark:hover:bg-brand-950/40 cursor-pointer';
    }

    return (
      <div
        key={seatCode}
        className="relative"
        onMouseEnter={() =>
          setHoveredSeat({
            seatCode,
            positionLabel,
            categoryLabel,
            price,
            statusLabel,
            isBlocked,
            isSelectedByActive,
            isSelectedByOther,
            assignedPassengerIdx,
          })
        }
        onMouseLeave={() => setHoveredSeat(null)}
      >
        <button
          type="button"
          data-seat-code={seatCode}
          disabled={isBlocked}
          onClick={() => {
            if (isBlocked) return;
            if (isSelectedByOther && assignedPassengerIdx !== undefined) {
              onSelectPassenger?.(assignedPassengerIdx);
              return;
            }
            onToggleSeat?.(seatCode, isBlocked);
          }}
          aria-label={`${seatCode}, ${positionLabel}, ${categoryLabel}, ${formatCurrency(price)}, ${statusLabel}`}
          className={seatStyle}
        >
          {/* Molded seat headrest */}
          <span
            aria-hidden="true"
            className={`absolute top-[3px] left-1.5 right-1.5 h-[3px] rounded-full ${
              isSelectedByActive || isSelectedByOther
                ? 'bg-white/45'
                : isBlocked
                ? 'bg-slate-300 dark:bg-slate-700'
                : 'bg-current opacity-20'
            }`}
          />

          {isSelectedByActive ? (
            <>
              <Check className="w-3 h-3 text-white mt-0.5" strokeWidth={3} />
              <span className="text-[8px] sm:text-[9px] font-black leading-none">{seatCode}</span>
            </>
          ) : isSelectedByOther ? (
            <>
              <span className="text-[8px] sm:text-[9px] font-black leading-none mt-1">P{assignedPassengerIdx + 1}</span>
              <span className="text-[7px] sm:text-[8px] opacity-90 leading-none">{seatCode}</span>
            </>
          ) : isOccupied ? (
            <span className="text-[9px] sm:text-[10px] font-bold">✕</span>
          ) : isUnavailable ? (
            <span className="text-[9px] sm:text-[10px] font-bold">—</span>
          ) : (
            <>
              <span className="text-[9px] sm:text-[10px] font-black leading-none mt-1">{seatCode.slice(-1)}</span>
              <span className="text-[7px] sm:text-[8px] font-semibold opacity-80 leading-none mt-0.5">₹{price}</span>
            </>
          )}
        </button>
      </div>
    );
  };

  return (
    <div
      data-testid="aircraft-seat-map-card"
      className="bg-surface border border-theme-border rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Header Bar */}
      <div className="bg-surface px-4 sm:px-6 py-5 border-b border-theme-border flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-50 dark:bg-brand-950/50 text-accent rounded-xl border border-brand-200/50 dark:border-brand-800/40">
            <Armchair className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-primary">
                {t('addons.seatSectionTitle')}
              </h2>
            </div>
            <p className="text-xs text-secondary font-medium mt-0.5">
              {t('addons.selectSeatsHint', { flight: flightNumber || cabinConfig.model })}
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
            {t('addons.totalSeatExtras')}
          </span>
          <span className="text-lg font-black text-accent">
            {pricing.totalSeatCost > 0 ? formatCurrency(pricing.totalSeatCost) : t('addons.includedFree')}
          </span>
        </div>
      </div>

      {/* Subtle Seat Preference Note */}
      <div className="bg-elevated/60 border-b border-theme-border px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs text-secondary flex-wrap">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-accent shrink-0" />
          <span>{t('addons.previewBannerDesc')}</span>
        </div>
        {onRefreshSeats && (
          <button
            type="button"
            onClick={onRefreshSeats}
            disabled={loadingSeats}
            className="text-[11px] font-bold text-accent hover:underline disabled:opacity-60 cursor-pointer shrink-0"
          >
            {loadingSeats ? 'Refreshing seat map...' : 'Refresh live seat map'}
          </button>
        )}
      </div>

      {seatConflictNotice && (
        <div
          role="alert"
          data-testid="seat-conflict-notice"
          className="mx-4 sm:mx-6 mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{seatConflictNotice}</span>
        </div>
      )}

      {/* Main Content Layout: Cabin Visualization + Side Assignment / Hover / Pricing Console */}
      <div className="p-3 sm:p-6 lg:p-7 bg-page/60">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* LEFT / CENTER: INTEGRATED TOP-VIEW AIRCRAFT CABIN */}
          <div className="lg:col-span-7 flex flex-col items-center">
            {/* Compact Legend */}
            <div className="w-full flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2 text-[10px] sm:text-[11px] font-bold text-secondary mb-4 px-1">
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border-2 border-theme-border bg-surface inline-block" />
                {t('addons.seatLegend.standard')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border-2 border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 inline-block" />
                {t('addons.seatLegend.preferred')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border-2 border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 inline-block" />
                {t('addons.seatLegend.frontRow')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border-2 border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 inline-block" />
                {t('addons.seatLegend.exitRow')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded bg-brand-600 inline-block" />
                {t('addons.seatLegend.selected')}
              </span>
              {passengerCount > 1 && (
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded bg-emerald-600 inline-block" />
                  {t('addons.seatLegend.other')}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 inline-flex items-center justify-center text-[9px] text-slate-500">✕</span>
                {t('addons.seatLegend.occupied')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border border-dashed border-slate-400 bg-slate-100 dark:bg-slate-900 inline-flex items-center justify-center text-[9px] text-slate-500">—</span>
                {t('addons.seatLegend.unavailable')}
              </span>
            </div>

            {/* Scrollable Aircraft Fuselage Viewport (sky-tinted canvas contrasts seamlessly against the fuselage hull) */}
            <div
              data-testid="aircraft-fuselage-viewport"
              className="w-full max-w-[560px] mx-auto overflow-y-auto overflow-x-hidden max-h-[600px] rounded-2xl border border-theme-border bg-gradient-to-b from-sky-50/75 via-slate-100/75 to-sky-50/60 dark:from-slate-950 dark:via-slate-900/95 dark:to-slate-950 px-2.5 py-4 sm:px-5 sm:py-5 shadow-inner"
            >
              <div className="relative mx-auto w-full max-w-[520px]">
                {/* 1. Seamless Tapered Nose Cone & Cockpit */}
                <AircraftNoseSection cockpitLabel={t('addons.aircraft.cockpit')} />

                {/* 2. Continuous Fuselage Barrel + Integrated Swept Wings */}
                <div className="relative mx-auto w-[68%]">
                  {/* Swept Wings anchored cleanly behind fuselage walls at overwing rows 8-15 */}
                  <AircraftWing side="left" />
                  <AircraftWing side="right" />

                  {/* Fuselage Skin & Cabin Interior */}
                  <div className="relative z-10 bg-surface border-x-[2px] border-slate-300 dark:border-slate-600 px-2.5 sm:px-4 pt-2 pb-3 shadow-[inset_10px_0_16px_-14px_rgba(15,23,42,0.18),inset_-10px_0_16px_-14px_rgba(15,23,42,0.18)]">
                    {/* Forward Galley & WC Lavatories tucked into fuselage neck */}
                    <div className="grid grid-cols-3 gap-1 sm:gap-1.5 text-[8px] sm:text-[10px] font-bold text-muted pb-2.5 border-b border-dashed border-theme-border">
                      <div className="rounded-md bg-elevated/90 border border-theme-border py-1 sm:py-1.5 px-1 text-center truncate">
                        {t('addons.aircraft.frontLav')}
                      </div>
                      <div className="rounded-md bg-brand-50/70 dark:bg-brand-950/35 border border-brand-200/60 dark:border-brand-800/50 text-accent py-1 sm:py-1.5 px-1 text-center truncate">
                        {t('addons.aircraft.frontGalley')}
                      </div>
                      <div className="rounded-md bg-elevated/90 border border-theme-border py-1 sm:py-1.5 px-1 text-center truncate">
                        {t('addons.aircraft.frontLav')}
                      </div>
                    </div>

                    {/* Forward Cabin L1/R1 Exit Doors mounted flush on fuselage skin */}
                    <div className="relative flex flex-col items-center gap-1 text-[7px] sm:text-[9px] font-black uppercase tracking-wider text-muted py-2 mb-1.5 border-b border-theme-border/60">
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className="inline-flex items-center whitespace-nowrap shrink-0 -ml-2.5 sm:-ml-4 px-1.5 py-0.5 rounded-r bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-y border-r border-emerald-300/80 dark:border-emerald-700/70">
                          ◄ {t('addons.aircraft.exitDoor')}
                        </span>
                        <span className="inline-flex items-center whitespace-nowrap shrink-0 -mr-2.5 sm:-mr-4 px-1.5 py-0.5 rounded-l bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-y border-l border-emerald-300/80 dark:border-emerald-700/70">
                          {t('addons.aircraft.exitDoor')} ►
                        </span>
                      </div>
                      <span className="text-[7.5px] sm:text-[9.5px] tracking-[0.06em] sm:tracking-[0.12em] text-secondary text-center leading-tight px-1">
                        {cabinConfig.model}
                      </span>
                    </div>

                    {/* Cabin Column Labels */}
                    <div className="grid grid-cols-[repeat(3,1fr)_22px_repeat(3,1fr)] sm:grid-cols-[repeat(3,1fr)_28px_repeat(3,1fr)] gap-1 sm:gap-1.5 mb-2 text-center text-[10px] sm:text-xs font-black text-secondary px-1">
                      <div>A<span className="block text-[7px] sm:text-[8px] font-semibold text-muted">{t('addons.seatType.window')}</span></div>
                      <div>B<span className="block text-[7px] sm:text-[8px] font-semibold text-muted">{t('addons.seatType.middle')}</span></div>
                      <div>C<span className="block text-[7px] sm:text-[8px] font-semibold text-muted">{t('addons.seatType.aisle')}</span></div>
                      <div className="text-[7px] sm:text-[8px] uppercase tracking-wider text-muted pt-1">Row</div>
                      <div>D<span className="block text-[7px] sm:text-[8px] font-semibold text-muted">{t('addons.seatType.aisle')}</span></div>
                      <div>E<span className="block text-[7px] sm:text-[8px] font-semibold text-muted">{t('addons.seatType.middle')}</span></div>
                      <div>F<span className="block text-[7px] sm:text-[8px] font-semibold text-muted">{t('addons.seatType.window')}</span></div>
                    </div>

                    {/* Seat Rows Inside Fuselage Walls */}
                    <div className="relative space-y-1.5 sm:space-y-2 px-1">
                      {/* Continuous Aisle Carpet Track */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[18px] sm:w-[24px] rounded-full bg-slate-100/85 dark:bg-slate-800/45 border-x border-dashed border-theme-border/80"
                      />

                      {cabinConfig.rows.map((rowMeta) => (
                        <div key={rowMeta.row} className="relative z-10">
                          {rowMeta.exit && rowMeta.row === 11 && (
                            <div className="relative flex flex-col items-center gap-0.5 sm:gap-1 bg-amber-50/90 dark:bg-amber-950/55 border border-amber-300 dark:border-amber-800 rounded-md px-2 py-1.5 my-1.5 text-amber-800 dark:text-amber-300">
                              <div className="w-full flex items-center justify-between gap-2 text-[7px] sm:text-[8.5px] font-black uppercase tracking-wider leading-none">
                                <span className="whitespace-nowrap">◄ {t('addons.aircraft.exitDoor')}</span>
                                <span className="whitespace-nowrap">{t('addons.aircraft.exitDoor')} ►</span>
                              </div>
                              <span className="text-[7.5px] sm:text-[9.5px] font-black uppercase tracking-[0.03em] sm:tracking-[0.07em] text-center leading-tight">
                                {t('addons.aircraft.emergencyExit')}
                              </span>
                            </div>
                          )}

                          <div className="relative grid grid-cols-[repeat(3,1fr)_22px_repeat(3,1fr)] sm:grid-cols-[repeat(3,1fr)_28px_repeat(3,1fr)] gap-1 sm:gap-1.5 items-center">
                            {/* Subtle cabin porthole windows along fuselage walls */}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -left-[13px] sm:-left-[20px] top-1/2 -translate-y-1/2 w-[3px] h-2.5 rounded-full bg-sky-300/75 dark:bg-sky-500/45"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -right-[13px] sm:-right-[20px] top-1/2 -translate-y-1/2 w-[3px] h-2.5 rounded-full bg-sky-300/75 dark:bg-sky-500/45"
                            />

                            {cabinConfig.leftColumns.map((col) => renderSeatButton(`${rowMeta.row}${col}`, rowMeta))}
                            <div className="text-center text-[10px] sm:text-xs font-black text-muted select-none py-1">
                              {rowMeta.row}
                            </div>
                            {cabinConfig.rightColumns.map((col) => renderSeatButton(`${rowMeta.row}${col}`, rowMeta))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Aft Exit Doors & Rear Service Galley / Lavatories */}
                    <div className="mt-3 pt-2.5 border-t border-dashed border-theme-border">
                      <div className="flex flex-col items-center gap-1 text-[7px] sm:text-[9px] font-black uppercase tracking-wider text-muted mb-2">
                        <div className="w-full flex items-center justify-between gap-2">
                          <span className="inline-flex items-center whitespace-nowrap shrink-0 -ml-2.5 sm:-ml-4 px-1.5 py-0.5 rounded-r bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-y border-r border-emerald-300/80 dark:border-emerald-700/70">
                            ◄ {t('addons.aircraft.exitDoor')}
                          </span>
                          <span className="inline-flex items-center whitespace-nowrap shrink-0 -mr-2.5 sm:-mr-4 px-1.5 py-0.5 rounded-l bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-y border-l border-emerald-300/80 dark:border-emerald-700/70">
                            {t('addons.aircraft.exitDoor')} ►
                          </span>
                        </div>
                        <span className="text-[7.5px] sm:text-[9px] tracking-[0.06em] sm:tracking-[0.1em] text-center leading-tight px-1">
                          {t('addons.aircraft.tail')}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 sm:gap-1.5 text-[8px] sm:text-[10px] font-bold text-muted">
                        <div className="rounded-md bg-elevated/90 border border-theme-border py-1 sm:py-1.5 px-1 text-center truncate">
                          {t('addons.aircraft.frontLav')}
                        </div>
                        <div className="rounded-md bg-brand-50/70 dark:bg-brand-950/35 border border-brand-200/60 dark:border-brand-800/50 text-accent py-1 sm:py-1.5 px-1 text-center truncate">
                          {t('addons.aircraft.rearGalley')}
                        </div>
                        <div className="rounded-md bg-elevated/90 border border-theme-border py-1 sm:py-1.5 px-1 text-center truncate">
                          {t('addons.aircraft.frontLav')}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Seamless Tapered Aft Empennage, Horizontal Stabilizers & Vertical Fin */}
                <AircraftTailSection />
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: HOVER INSPECTOR + PASSENGER ASSIGNMENT + SEAT PRICING */}
          <div className="lg:col-span-5 space-y-4">

            {/* Live Seat Hover / Inspector Card */}
            <div className="bg-surface border border-theme-border rounded-2xl p-4 shadow-xs min-h-[112px] flex flex-col justify-center">
              {hoveredSeat ? (
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-primary">Seat {hoveredSeat.seatCode}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-elevated text-secondary border border-theme-border">
                        {hoveredSeat.positionLabel}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-secondary mt-0.5">{hoveredSeat.categoryLabel}</p>
                    <p className={`text-[11px] font-bold mt-1.5 ${
                      hoveredSeat.isBlocked
                        ? 'text-muted'
                        : hoveredSeat.isSelectedByActive
                        ? 'text-accent'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {hoveredSeat.statusLabel}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] uppercase tracking-wider text-muted font-bold block">Fee</span>
                    <span className="text-base font-black text-accent">
                      {hoveredSeat.isBlocked ? '—' : formatCurrency(hoveredSeat.price)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-secondary text-xs">
                  <div className="w-9 h-9 rounded-xl bg-elevated border border-theme-border flex items-center justify-center shrink-0">
                    <Info className="w-4 h-4 text-accent" />
                  </div>
                  <p className="leading-relaxed">{t('addons.clickToAssign')}</p>
                </div>
              )}
            </div>

            {/* Passenger Assignment Panel */}
            <div data-testid="selected-seats-summary" className="bg-surface border border-theme-border rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-theme-border">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-accent" />
                  <h3 className="text-sm font-black text-primary uppercase tracking-wider">
                    {t('addons.assignPassengerLabel')}
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-accent bg-brand-50 dark:bg-brand-950/50 px-2.5 py-0.5 rounded-full">
                  {t('addons.assignedProgress', {
                    assigned: assignedCount,
                    total: passengerCount,
                    remaining: remainingCount,
                  })}
                </span>
              </div>

              <div className="space-y-2.5">
                {passengers.map((p, idx) => {
                  const assignedSeat = selectedSeats[idx];
                  const isActive = activePassengerIndex === idx;
                  return (
                    <div
                      key={`seat_assign_${idx}`}
                      onClick={() => onSelectPassenger?.(idx)}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        isActive
                          ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/40 ring-1 ring-brand-500/30'
                          : 'border-theme-border bg-page/60 hover:bg-elevated'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${
                            isActive
                              ? 'bg-brand-600 text-white'
                              : 'bg-elevated text-secondary border border-theme-border'
                          }`}
                        >
                          P{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-primary truncate">
                            {getPassengerName(p, idx)}
                          </div>
                          <div className="text-[11px] text-muted">
                            {assignedSeat
                              ? `${getSeatPositionLabel(assignedSeat)} · ${getSeatCategoryLabel(assignedSeat)}`
                              : t('addons.noSeatSelected')}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {assignedSeat ? (
                          <>
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 text-xs font-black">
                              {assignedSeat} · {formatCurrency(seatPriceFor(assignedSeat, fareId))}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemoveSeat?.(idx);
                              }}
                              aria-label={`${t('common.remove')} ${assignedSeat}`}
                              className="p-1 rounded-lg text-muted hover:text-danger hover:bg-elevated transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <span className="text-xs font-bold text-accent">
                            {t('addons.chooseSeatCta')}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Seat Cost Breakdown */}
              <div className="pt-3 border-t border-theme-border space-y-2 text-xs">
                <div className="flex items-center justify-between text-secondary">
                  <span>{t('addons.baseSeatFee')}</span>
                  <span className="font-bold text-primary">{formatCurrency(pricing.baseSeatCharge)}</span>
                </div>
                <div className="flex items-center justify-between text-secondary">
                  <span>{t('addons.premiumExitSurcharge')}</span>
                  <span className="font-bold text-primary">{formatCurrency(pricing.premiumExitSurcharge)}</span>
                </div>
                <div className="pt-2 border-t border-theme-border flex items-center justify-between">
                  <span className="font-black text-sm text-primary">{t('addons.totalSeatCost')}</span>
                  <span className="text-lg font-black text-accent">
                    {pricing.totalSeatCost > 0 ? formatCurrency(pricing.totalSeatCost) : t('addons.includedFree')}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-start gap-2 text-[11px] text-muted leading-snug">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-accent" />
                <span>{t('addons.previewBannerDesc')}</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
