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

export default function AircraftSeatMap({
  flightNumber = '',
  passengers = [],
  selectedSeats = {},
  activePassengerIndex = 0,
  onSelectPassenger,
  onToggleSeat,
  onRemoveSeat,
  formatCurrency,
  cabinConfig = AIRCRAFT_CABIN_CONFIG,
}) {
  const { t } = useSettings();
  const [hoveredSeat, setHoveredSeat] = useState(null);

  const passengerCount = Math.max(1, passengers.length || 1);
  const assignedCount = Object.keys(selectedSeats).filter((k) => Boolean(selectedSeats[k])).length;
  const remainingCount = Math.max(0, passengerCount - assignedCount);

  const pricing = useMemo(
    () => computeSeatPricingBreakdown(selectedSeats),
    [selectedSeats]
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
    const isOccupied = OCCUPIED_SEATS.has(seatCode);
    const isUnavailable = UNAVAILABLE_SEATS.has(seatCode);
    const isBlocked = isOccupied || isUnavailable;

    const assignedEntry = Object.entries(selectedSeats).find(([, code]) => code === seatCode);
    const assignedPassengerIdx = assignedEntry ? Number(assignedEntry[0]) : undefined;
    const isSelectedByActive = selectedSeats[activePassengerIndex] === seatCode;
    const isSelectedByOther = assignedPassengerIdx !== undefined && !isSelectedByActive;
    const price = rowMeta.price;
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
      'relative h-11 sm:h-12 w-full rounded-t-xl rounded-b-md border-2 flex flex-col items-center justify-center transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ';

    if (isOccupied) {
      seatStyle +=
        'bg-slate-200/80 dark:bg-slate-800/80 text-slate-400 dark:text-slate-600 border-slate-300 dark:border-slate-700 cursor-not-allowed';
    } else if (isUnavailable) {
      seatStyle +=
        'bg-slate-100 dark:bg-slate-900/80 text-slate-400 dark:text-slate-600 border-dashed border-slate-300 dark:border-slate-700 cursor-not-allowed opacity-70';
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
          {/* Headrest detail */}
          <span
            aria-hidden="true"
            className={`absolute top-1 left-2 right-2 h-1 rounded-full ${
              isSelectedByActive || isSelectedByOther
                ? 'bg-white/40'
                : isBlocked
                ? 'bg-slate-300 dark:bg-slate-700'
                : 'bg-current opacity-15'
            }`}
          />

          {isSelectedByActive ? (
            <>
              <Check className="w-3.5 h-3.5 text-white mt-0.5" strokeWidth={3} />
              <span className="text-[9px] font-black leading-none">{seatCode}</span>
            </>
          ) : isSelectedByOther ? (
            <>
              <span className="text-[9px] font-black leading-none mt-1">P{assignedPassengerIdx + 1}</span>
              <span className="text-[8px] opacity-90 leading-none">{seatCode}</span>
            </>
          ) : isOccupied ? (
            <span className="text-[10px] font-bold">✕</span>
          ) : isUnavailable ? (
            <span className="text-[10px] font-bold">—</span>
          ) : (
            <>
              <span className="text-[10px] font-black leading-none mt-1">{seatCode.slice(-1)}</span>
              <span className="text-[8px] font-semibold opacity-80 leading-none mt-0.5">₹{price}</span>
            </>
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="bg-surface border border-theme-border rounded-2xl overflow-hidden shadow-sm">
      {/* Header Bar */}
      <div className="bg-surface px-5 sm:px-6 py-5 border-b border-theme-border flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-50 dark:bg-brand-950/50 text-accent rounded-xl border border-brand-200/50 dark:border-brand-800/40">
            <Armchair className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-primary">
                {t('addons.seatSectionTitle')}
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60">
                <Sparkles className="w-3 h-3" /> {t('addons.demoLayoutBadge')}
              </span>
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

      {/* Preview-Only Disclosure */}
      <div className="bg-amber-50/90 dark:bg-amber-950/30 border-b border-amber-200/70 dark:border-amber-900/50 px-5 sm:px-6 py-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">{t('addons.previewBannerTitle')} </span>
          <span>{t('addons.previewBannerDesc')}</span>
        </div>
      </div>

      {/* Main Content Layout: Cabin Visualization + Side Assignment / Hover / Pricing Console */}
      <div className="p-4 sm:p-6 lg:p-7 bg-page/60">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* LEFT / CENTER: TOP-VIEW AIRCRAFT CABIN */}
          <div className="lg:col-span-7 flex flex-col items-center">
            {/* Compact Legend */}
            <div className="w-full flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-bold text-secondary mb-5 px-2">
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded border-2 border-theme-border bg-surface inline-block" />
                {t('addons.seatLegend.standard')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded border-2 border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 inline-block" />
                {t('addons.seatLegend.preferred')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded border-2 border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 inline-block" />
                {t('addons.seatLegend.frontRow')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded border-2 border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 inline-block" />
                {t('addons.seatLegend.exitRow')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded bg-brand-600 inline-block" />
                {t('addons.seatLegend.selected')}
              </span>
              {passengerCount > 1 && (
                <span className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-emerald-600 inline-block" />
                  {t('addons.seatLegend.other')}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 inline-flex items-center justify-center text-[9px] text-slate-500">✕</span>
                {t('addons.seatLegend.occupied')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded border border-dashed border-slate-400 bg-slate-100 dark:bg-slate-900 inline-flex items-center justify-center text-[9px] text-slate-500">—</span>
                {t('addons.seatLegend.unavailable')}
              </span>
            </div>

            {/* Scrollable Aircraft Fuselage Viewport */}
            <div className="w-full max-w-[520px] mx-auto overflow-y-auto max-h-[580px] rounded-3xl border border-theme-border bg-elevated/50 p-2 sm:p-4 shadow-inner">
              <div className="relative mx-auto max-w-[440px]">

                {/* SVG Tapered Nose Cone & Cockpit */}
                <div className="relative mx-auto w-full max-w-[360px]">
                  <svg viewBox="0 0 360 132" className="w-full block drop-shadow-xs" aria-hidden="true">
                    <path
                      d="M180 6 C110 8, 22 60, 12 132 L348 132 C338 60, 250 8, 180 6 Z"
                      className="fill-surface stroke-strong"
                      strokeWidth="2.5"
                    />
                    {/* Nose radome divider */}
                    <path d="M112 36 Q180 28 248 36" className="stroke-theme-border" strokeWidth="1.5" fill="none" strokeDasharray="3 3" />
                    {/* Cockpit dual windshield panes */}
                    <path d="M126 58 L174 44 L174 72 L112 80 Z" className="fill-slate-800 dark:fill-slate-950 stroke-slate-500" strokeWidth="1.5" />
                    <path d="M234 58 L186 44 L186 72 L248 80 Z" className="fill-slate-800 dark:fill-slate-950 stroke-slate-500" strokeWidth="1.5" />
                    {/* Windshield specular */}
                    <path d="M132 62 L168 51" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.65" strokeLinecap="round" />
                    <path d="M228 62 L192 51" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.65" strokeLinecap="round" />
                  </svg>

                  {/* Cockpit & Front Service Galley */}
                  <div className="bg-surface border-x-2 border-strong px-4 pb-3 pt-1 text-center">
                    <div className="text-[10px] font-black uppercase tracking-[0.22em] text-muted mb-2.5 flex items-center justify-center gap-1.5">
                      <Plane className="w-3.5 h-3.5 text-accent" />
                      <span>{t('addons.aircraft.cockpit')}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-muted">
                      <div className="rounded-lg bg-elevated border border-theme-border py-1.5 px-1">
                        {t('addons.aircraft.frontLav')}
                      </div>
                      <div className="rounded-lg bg-brand-50/60 dark:bg-brand-950/30 border border-brand-200/50 dark:border-brand-800/40 text-accent py-1.5 px-1">
                        {t('addons.aircraft.frontGalley')}
                      </div>
                      <div className="rounded-lg bg-elevated border border-theme-border py-1.5 px-1">
                        {t('addons.aircraft.frontLav')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Main Cabin Body with Swept Over-Wing Silhouettes */}
                <div className="relative mx-auto w-full max-w-[360px] bg-surface border-x-2 border-strong px-3 sm:px-5 py-4">
                  {/* Left & Right Swept Aircraft Wings (visible beside mid-cabin on sm+) */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:block pointer-events-none absolute -left-[46px] top-[36%] w-[46px] h-[180px]"
                  >
                    <svg viewBox="0 0 46 180" className="w-full h-full">
                      <path
                        d="M46 0 L6 52 L2 148 L46 168 Z"
                        className="fill-elevated stroke-strong"
                        strokeWidth="2"
                      />
                      <path d="M14 58 L12 140" className="stroke-accent" strokeWidth="2" strokeOpacity="0.45" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div
                    aria-hidden="true"
                    className="hidden sm:block pointer-events-none absolute -right-[46px] top-[36%] w-[46px] h-[180px]"
                  >
                    <svg viewBox="0 0 46 180" className="w-full h-full">
                      <path
                        d="M0 0 L40 52 L44 148 L0 168 Z"
                        className="fill-elevated stroke-strong"
                        strokeWidth="2"
                      />
                      <path d="M32 58 L34 140" className="stroke-accent" strokeWidth="2" strokeOpacity="0.45" strokeLinecap="round" />
                    </svg>
                  </div>

                  {/* Front Cabin Exit Doors */}
                  <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-muted border-b border-dashed border-theme-border pb-2 mb-3">
                    <span className="px-1.5 py-0.5 rounded bg-elevated border border-theme-border">◄ {t('addons.aircraft.exitDoor')}</span>
                    <span className="text-[10px] tracking-widest text-secondary">{cabinConfig.model}</span>
                    <span className="px-1.5 py-0.5 rounded bg-elevated border border-theme-border">{t('addons.aircraft.exitDoor')} ►</span>
                  </div>

                  {/* Column Labels */}
                  <div className="grid grid-cols-[repeat(3,1fr)_34px_repeat(3,1fr)] gap-1.5 mb-2.5 text-center text-xs font-black text-secondary">
                    <div>A<span className="block text-[8px] font-semibold text-muted">{t('addons.seatType.window')}</span></div>
                    <div>B<span className="block text-[8px] font-semibold text-muted">{t('addons.seatType.middle')}</span></div>
                    <div>C<span className="block text-[8px] font-semibold text-muted">{t('addons.seatType.aisle')}</span></div>
                    <div className="text-[9px] uppercase tracking-wider text-muted pt-1.5">Row</div>
                    <div>D<span className="block text-[8px] font-semibold text-muted">{t('addons.seatType.aisle')}</span></div>
                    <div>E<span className="block text-[8px] font-semibold text-muted">{t('addons.seatType.middle')}</span></div>
                    <div>F<span className="block text-[8px] font-semibold text-muted">{t('addons.seatType.window')}</span></div>
                  </div>

                  {/* Seat Grid with Central Aisle Track */}
                  <div className="relative space-y-2">
                    {/* Subtle Aisle Carpet Guide */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[30px] rounded-full bg-elevated/70 border-x border-dashed border-theme-border"
                    />

                    {cabinConfig.rows.map((rowMeta) => (
                      <div key={rowMeta.row} className="relative z-10">
                        {rowMeta.exit && rowMeta.row === 11 && (
                          <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-lg px-2 py-1 mb-2">
                            <span>◄ {t('addons.aircraft.exitDoor')}</span>
                            <span>{t('addons.aircraft.emergencyExit')}</span>
                            <span>{t('addons.aircraft.exitDoor')} ►</span>
                          </div>
                        )}

                        <div className="grid grid-cols-[repeat(3,1fr)_34px_repeat(3,1fr)] gap-1.5 items-center">
                          {cabinConfig.leftColumns.map((col) => renderSeatButton(`${rowMeta.row}${col}`, rowMeta))}
                          <div className="text-center text-xs font-black text-muted select-none py-1">
                            {rowMeta.row}
                          </div>
                          {cabinConfig.rightColumns.map((col) => renderSeatButton(`${rowMeta.row}${col}`, rowMeta))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Rear Galley, Lavatories & SVG Tail Stabilizers */}
                <div className="relative mx-auto w-full max-w-[360px]">
                  <div className="bg-surface border-x-2 border-strong px-4 pt-3 pb-2 text-center">
                    <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-muted border-t border-dashed border-theme-border pt-2 mb-2">
                      <span>◄ {t('addons.aircraft.exitDoor')}</span>
                      <span>{t('addons.aircraft.tail')}</span>
                      <span>{t('addons.aircraft.exitDoor')} ►</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-muted">
                      <div className="rounded-lg bg-elevated border border-theme-border py-1.5 px-1">
                        {t('addons.aircraft.frontLav')}
                      </div>
                      <div className="rounded-lg bg-brand-50/60 dark:bg-brand-950/30 border border-brand-200/50 dark:border-brand-800/40 text-accent py-1.5 px-1">
                        {t('addons.aircraft.rearGalley')}
                      </div>
                      <div className="rounded-lg bg-elevated border border-theme-border py-1.5 px-1">
                        {t('addons.aircraft.frontLav')}
                      </div>
                    </div>
                  </div>

                  {/* Tail Cone & Horizontal Stabilizers */}
                  <svg viewBox="0 0 360 112" className="w-full block" aria-hidden="true">
                    {/* Left Horizontal Stabilizer */}
                    <path d="M98 34 L18 72 L24 94 L126 70 Z" className="fill-elevated stroke-strong" strokeWidth="2" />
                    {/* Right Horizontal Stabilizer */}
                    <path d="M262 34 L342 72 L336 94 L234 70 Z" className="fill-elevated stroke-strong" strokeWidth="2" />
                    {/* Tapered Aft Fuselage */}
                    <path
                      d="M12 0 L348 0 C328 54, 248 96, 180 106 C112 96, 32 54, 12 0 Z"
                      className="fill-surface stroke-strong"
                      strokeWidth="2.5"
                    />
                    {/* Vertical Rudder Fin */}
                    <path d="M174 36 L186 36 L183 102 L177 102 Z" className="fill-brand-600/80" />
                  </svg>
                </div>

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
                              {assignedSeat} · {formatCurrency(seatPriceFor(assignedSeat))}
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
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                <span>{t('addons.previewBannerDesc')}</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
