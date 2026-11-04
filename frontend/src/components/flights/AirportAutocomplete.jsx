/**
 * AirportAutocomplete
 * A reusable airport search input with dropdown suggestions.
 * Uses the same placesService.searchPlaces('airport') call as the Dashboard.
 *
 * Props:
 *   value        – display string (city name, airport name, or IATA code)
 *   airport      – the currently *selected* airport object { code, name, city, country }
 *   onChange     – called with (text) when the user is typing; clears the selection
 *   onSelect     – called with (airportObject) when the user picks a suggestion
 *   placeholder  – input placeholder
 *   id           – html id for the <input>
 *   className    – extra classes for the wrapper div
 */
import React, { useState, useRef } from 'react';
import { MapPin, Loader2, AlertTriangle } from 'lucide-react';
import { placesService } from '../../services/places.service';

export default function AirportAutocomplete({
  value,
  airport,
  onChange,
  onSelect,
  placeholder = 'Airport or city',
  id,
  className = '',
  disabledCode = null,
  disabledReason = 'selected',
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const timer = useRef(null);
  const abortRef = useRef(null);
  const itemRefs = useRef([]);

  React.useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  React.useEffect(() => {
    setHighlightedIndex(suggestions.length > 0 ? 0 : -1);
  }, [suggestions]);

  const lookup = async (q, hasLocalMatches = false) => {
    const clean = String(q || '').trim();
    if (!clean) {
      if (abortRef.current) abortRef.current.abort();
      setSuggestions([]);
      setError('');
      setLoading(false);
      setOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    // 1. Instant client-side cache check
    const cached = placesService.getCachedPlaces(clean, 'airport');
    if (cached && Array.isArray(cached.results) && cached.results.length > 0) {
      if (abortRef.current) abortRef.current.abort();
      setSuggestions(cached.results);
      setError('');
      setLoading(false);
      setOpen(true);
      return;
    }

    // 2. Abort prior in-flight request
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    const signal = abortRef.current.signal;

    setLoading(true);
    setError('');
    try {
      const result = await placesService.searchPlaces(clean, 'airport', { signal });
      if (signal.aborted) return;

      const list = Array.isArray(result?.results) ? result.results : [];
      if (list.length > 0) {
        setSuggestions(list);
      }
      setOpen(true);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      if (!hasLocalMatches) {
        setSuggestions([]);
        setError(err?.response?.data?.message || err?.message || 'Failed to search airports');
      }
      setOpen(true);
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  };

  const handleChange = (e) => {
    const text = e.target.value.toUpperCase();
    onChange(text);
    if (timer.current) clearTimeout(timer.current);

    const clean = text.trim();
    if (!clean) {
      if (abortRef.current) abortRef.current.abort();
      setSuggestions([]);
      setError('');
      setLoading(false);
      setOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    // 1. Instant local matching (0ms)
    const localMatches = placesService.matchLocalAirports(clean);
    if (localMatches.length > 0) {
      setSuggestions(localMatches);
      setError('');
      setOpen(true);
    }

    // 2. Instant cache check if previously enriched
    const cached = placesService.getCachedPlaces(clean, 'airport');
    if (cached && Array.isArray(cached.results) && cached.results.length > 0) {
      if (abortRef.current) abortRef.current.abort();
      setSuggestions(cached.results);
      setError('');
      setLoading(false);
      setOpen(true);
      return;
    }

    timer.current = setTimeout(() => lookup(clean, localMatches.length > 0), 180);
  };

  const handleSelect = (opt) => {
    const code = (opt.iataCode || opt.code ||
      (String(opt.name || '').match(/\(([A-Z]{3})\)/)?.[1] ?? '')).toUpperCase();

    if (disabledCode && code === disabledCode.toUpperCase()) {
      return;
    }

    const addr = String(opt.address || opt.city || '').split(',').map(p => p.trim()).filter(Boolean);
    const cityName = opt.city || addr[0] || '';
    const airportName = opt.displayName || opt.name || '';
    const selected = {
      code,
      id: opt.id,
      name: airportName,
      city: cityName,
      country: opt.country || addr[addr.length - 1] || '',
    };
    onSelect(selected);
    setSuggestions([]);
    setError('');
    setOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open && suggestions.length > 0) {
        setOpen(true);
        setHighlightedIndex(0);
        return;
      }
      if (suggestions.length === 0) return;
      setHighlightedIndex((prev) => {
        const next = prev + 1 >= suggestions.length ? 0 : prev + 1;
        itemRefs.current[next]?.scrollIntoView({ block: 'nearest' });
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open && suggestions.length > 0) {
        setOpen(true);
        setHighlightedIndex(suggestions.length - 1);
        return;
      }
      if (suggestions.length === 0) return;
      setHighlightedIndex((prev) => {
        const next = prev - 1 < 0 ? suggestions.length - 1 : prev - 1;
        itemRefs.current[next]?.scrollIntoView({ block: 'nearest' });
        return next;
      });
    } else if (e.key === 'Enter') {
      if (open && suggestions.length > 0) {
        e.preventDefault();
        const targetIndex = highlightedIndex >= 0 ? highlightedIndex : 0;
        const targetOpt = suggestions[targetIndex];
        if (targetOpt) {
          handleSelect(targetOpt);
        }
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const handleBlur = () => setTimeout(() => {
    setOpen(false);
    setHighlightedIndex(-1);
  }, 250);

  const handleFocus = () => {
    const clean = (value || '').trim();
    if (clean) {
      const localMatches = placesService.matchLocalAirports(clean);
      if (localMatches.length > 0) {
        setSuggestions(localMatches);
        setOpen(true);
      }
      lookup(clean, localMatches.length > 0);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        type="text"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-activedescendant={highlightedIndex >= 0 ? `${id}-opt-${highlightedIndex}` : undefined}
        className="bg-transparent border-none font-black text-sm p-1 outline-none w-full uppercase placeholder-slate-400"
      />
      {/* Sub-label: show selected airport name and IATA code when airport is confirmed */}
      {airport && (
        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-none px-1 -mt-1 truncate">
          {airport.name ? `${airport.name} (${airport.code})` : `${airport.city} (${airport.code})`}
        </div>
      )}

      {/* Dropdown */}
      {(open || loading) && (
        <div className="absolute z-50 top-full left-0 mt-1 w-full sm:w-96 max-w-[calc(100vw-2rem)] bg-surface border border-theme-border rounded-xl shadow-2xl overflow-hidden">
          {/* Subtle background progress bar when updating */}
          {loading && suggestions.length > 0 && (
            <div className="h-0.5 w-full bg-brand-500 animate-pulse" />
          )}

          {loading && suggestions.length === 0 ? (
            <div className="px-4 py-3 flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Searching airports…
            </div>
          ) : error && suggestions.length === 0 ? (
            <div className="px-4 py-3 flex items-center gap-2 text-sm font-semibold text-red-500">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
            </div>
          ) : suggestions.length === 0 ? (
            <div className="px-4 py-3 text-sm font-semibold text-slate-500">No airports found</div>
          ) : (
            <ul role="listbox" className="max-h-80 overflow-y-auto divide-y divide-theme-border">
              {suggestions.map((opt, idx) => {
                const code = (opt.iataCode || opt.code ||
                  (String(opt.name || '').match(/\(([A-Z]{3})\)/)?.[1] ?? '')).toUpperCase();
                const isDisabled = Boolean(disabledCode && code === disabledCode.toUpperCase());
                const isHighlighted = idx === highlightedIndex;

                return (
                  <li
                    key={opt.id || idx}
                    id={`${id}-opt-${idx}`}
                    ref={(el) => (itemRefs.current[idx] = el)}
                    role="option"
                    aria-selected={isHighlighted}
                    aria-disabled={isDisabled}
                    onMouseEnter={() => !isDisabled && setHighlightedIndex(idx)}
                    onMouseDown={(e) => {
                      if (!isDisabled) {
                        e.preventDefault();
                        handleSelect(opt);
                      }
                    }}
                    onClick={(e) => {
                      if (!isDisabled) {
                        e.preventDefault();
                        handleSelect(opt);
                      }
                    }}
                    className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                      isDisabled
                        ? 'opacity-40 cursor-not-allowed bg-slate-50/50 dark:bg-slate-900/50'
                        : isHighlighted
                        ? 'bg-brand-50 dark:bg-brand-950/60 ring-1 ring-inset ring-brand-500/30 cursor-pointer'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer'
                    }`}
                  >
                    <MapPin className={`w-4 h-4 mt-1 shrink-0 ${isDisabled ? 'text-slate-400' : 'text-brand-600'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-primary text-sm truncate">
                        {opt.displayName || opt.name}
                      </div>
                      <div className="text-xs text-secondary flex justify-between items-center gap-4 mt-0.5">
                        <span className="truncate">{opt.address}</span>
                        {isDisabled ? (
                          <span className="text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded font-black uppercase shrink-0">
                            Already {disabledReason}
                          </span>
                        ) : code ? (
                          <span className="text-brand-600 bg-brand-50 dark:bg-brand-950/40 px-1.5 py-0.5 rounded text-[11px] font-black uppercase shrink-0">
                            {code}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
