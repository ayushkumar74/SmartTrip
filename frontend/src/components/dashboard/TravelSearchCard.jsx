import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plane, Hotel, Calendar, Users, MapPin, Loader2, X, ChevronDown, Check, Search, AlertTriangle } from 'lucide-react';
import Button from '../ui/Button';
import { placesService } from '../../services/places.service';
import { useSettings } from '../../context/SettingsContext';

const todayIso = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
};

const tomorrowIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
};

const dayAfterTomorrowIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
};

export default function TravelSearchCard({ activeTab = 'flights', onSearch }) {
  const { t } = useSettings();
  const isCompact = false;
  const navigate = useNavigate();
  const location = useLocation();


  const [isSearching, setIsSearching] = useState(false);
  const [searchType, setSearchType] = useState('');

  // FLIGHTS STATE
  const [flightFrom, setFlightFrom] = useState('');
  const [flightTo, setFlightTo] = useState('');
  const [flightDep, setFlightDep] = useState(tomorrowIso());
  const [flightRet, setFlightRet] = useState('');
  const [tripType, setTripType] = useState('oneway');
  const returnDateInputRef = useRef(null);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [flightChildAges, setFlightChildAges] = useState([]);
  const [showTravelers, setShowTravelers] = useState(false);
  const [cabinClass, setCabinClass] = useState('Economy');
  const [showCabinClass, setShowCabinClass] = useState(false);
  const [specialFare, setSpecialFare] = useState('Regular');
  const [searchFeedback, setSearchFeedback] = useState('');

  const [fromAirport, setFromAirport] = useState(null);
  const [toAirport, setToAirport] = useState(null);

  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);
  const [fromLoading, setFromLoading] = useState(false);
  const [toLoading, setToLoading] = useState(false);
  const [fromError, setFromError] = useState('');
  const [toError, setToError] = useState('');
  const [fromShow, setFromShow] = useState(false);
  const [toShow, setToShow] = useState(false);
  const [fromHighlightedIndex, setFromHighlightedIndex] = useState(-1);
  const [toHighlightedIndex, setToHighlightedIndex] = useState(-1);

  // HOTELS STATE
  const [hotelDest, setHotelDest] = useState('');
  const [hotelIn, setHotelIn] = useState(tomorrowIso());
  const [hotelOut, setHotelOut] = useState(dayAfterTomorrowIso());
  const [selectedHotelDest, setSelectedHotelDest] = useState(null);
  const [hotelDestSuggestions, setHotelDestSuggestions] = useState([]);
  const [hotelDestLoading, setHotelDestLoading] = useState(false);
  const [hotelDestError, setHotelDestError] = useState('');
  const [hotelDestShow, setHotelDestShow] = useState(false);
  const [hotelDestHighlightedIndex, setHotelDestHighlightedIndex] = useState(-1);
  
  const [hotelAdults, setHotelAdults] = useState(2);
  const [hotelChildren, setHotelChildren] = useState(0);
  const [hotelRooms, setHotelRooms] = useState(1);
  const [hotelChildAges, setHotelChildAges] = useState([]);
  const [showHotelGuests, setShowHotelGuests] = useState(false);

  const [planDestination, setPlanDestination] = useState('');
  const [packageDestination, setPackageDestination] = useState('');
  const [exploreQuery, setExploreQuery] = useState('');

  const navTimerRef = useRef(null);
  const isMountedRef = useRef(true);
  const fromTimer = useRef(null);
  const toTimer = useRef(null);
  const fromAbortRef = useRef(null);
  const toAbortRef = useRef(null);
  const hotelDestTimer = useRef(null);

  const fromContainerRef = useRef(null);
  const toContainerRef = useRef(null);
  const hotelDestContainerRef = useRef(null);
  const [fromDropdownStyle, setFromDropdownStyle] = useState({});
  const [toDropdownStyle, setToDropdownStyle] = useState({});
  const [hotelDestDropdownStyle, setHotelDestDropdownStyle] = useState({});

  const updateFromDropdownPosition = useCallback(() => {
    if (!fromContainerRef.current) return;
    const rect = fromContainerRef.current.getBoundingClientRect();
    const dropdownWidth = Math.min(Math.max(rect.width, 320), 420, window.innerWidth - 32);
    let left = rect.left;
    if (left + dropdownWidth > window.innerWidth - 16) {
      left = Math.max(16, window.innerWidth - dropdownWidth - 16);
    }
    if (left < 16) left = 16;

    const top = Math.round(rect.bottom + 4);
    const spaceBelow = Math.max(60, window.innerHeight - top - 12);
    const maxHeight = Math.min(320, spaceBelow);

    setFromDropdownStyle({
      position: 'fixed',
      top,
      left: Math.round(left),
      width: Math.round(dropdownWidth),
      maxHeight: Math.round(maxHeight),
      zIndex: 9999,
    });
  }, []);

  const updateToDropdownPosition = useCallback(() => {
    if (!toContainerRef.current) return;
    const rect = toContainerRef.current.getBoundingClientRect();
    const dropdownWidth = Math.min(Math.max(rect.width, 320), 420, window.innerWidth - 32);
    let left = rect.left;
    if (left + dropdownWidth > window.innerWidth - 16) {
      left = Math.max(16, window.innerWidth - dropdownWidth - 16);
    }
    if (left < 16) left = 16;

    const top = Math.round(rect.bottom + 4);
    const spaceBelow = Math.max(60, window.innerHeight - top - 12);
    const maxHeight = Math.min(320, spaceBelow);

    setToDropdownStyle({
      position: 'fixed',
      top,
      left: Math.round(left),
      width: Math.round(dropdownWidth),
      maxHeight: Math.round(maxHeight),
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    if (!fromShow) return;
    updateFromDropdownPosition();
    const handleUpdate = () => updateFromDropdownPosition();
    window.addEventListener('scroll', handleUpdate, { passive: true, capture: true });
    window.addEventListener('resize', handleUpdate, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleUpdate, { capture: true });
      window.removeEventListener('resize', handleUpdate);
    };
  }, [fromShow, flightFrom, updateFromDropdownPosition]);

  useEffect(() => {
    if (!toShow) return;
    updateToDropdownPosition();
    const handleUpdate = () => updateToDropdownPosition();
    window.addEventListener('scroll', handleUpdate, { passive: true, capture: true });
    window.addEventListener('resize', handleUpdate, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleUpdate, { capture: true });
      window.removeEventListener('resize', handleUpdate);
    };
  }, [toShow, flightTo, updateToDropdownPosition]);

  const updateHotelDestDropdownPosition = useCallback(() => {
    if (!hotelDestContainerRef.current) return;
    const rect = hotelDestContainerRef.current.getBoundingClientRect();
    const dropdownWidth = Math.min(Math.max(rect.width, 360), 450, window.innerWidth - 32);
    let left = rect.left;
    if (left + dropdownWidth > window.innerWidth - 16) {
      left = Math.max(16, window.innerWidth - dropdownWidth - 16);
    }
    if (left < 16) left = 16;

    const top = Math.round(rect.bottom + 4);
    const spaceBelow = Math.max(60, window.innerHeight - top - 12);
    const maxHeight = Math.min(320, spaceBelow);

    setHotelDestDropdownStyle({
      position: 'fixed',
      top,
      left: Math.round(left),
      width: Math.round(dropdownWidth),
      maxHeight: Math.round(maxHeight),
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    if (!hotelDestShow) return;
    updateHotelDestDropdownPosition();
    const handleUpdate = () => updateHotelDestDropdownPosition();
    window.addEventListener('scroll', handleUpdate, { passive: true, capture: true });
    const handleOutsideClick = (e) => {
      if (
        hotelDestContainerRef.current &&
        !hotelDestContainerRef.current.contains(e.target) &&
        !e.target.closest('[data-testid="hotel-dest-dropdown"]')
      ) {
        setHotelDestShow(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      window.removeEventListener('scroll', handleUpdate, { capture: true });
      window.removeEventListener('resize', handleUpdate);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [hotelDestShow, hotelDest, updateHotelDestDropdownPosition]);

  const resetSearchTransition = useCallback(() => {
    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    setIsSearching(false);
    setSearchType('');
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current);
        navTimerRef.current = null;
      }
      if (fromTimer.current) clearTimeout(fromTimer.current);
      if (toTimer.current) clearTimeout(toTimer.current);
      if (fromAbortRef.current) fromAbortRef.current.abort();
      if (toAbortRef.current) toAbortRef.current.abort();
      if (hotelDestTimer.current) clearTimeout(hotelDestTimer.current);
    };
  }, []);

  useEffect(() => {
    resetSearchTransition();
    setSearchFeedback('');
  }, [activeTab, location.pathname, location.hash, resetSearchTransition]);

  const airportLookup = async (query, side, hasLocalMatches = false) => {
    const q = String(query || '').trim();
    if (!q) {
      if (side === 'from') {
        if (fromAbortRef.current) fromAbortRef.current.abort();
        setFromSuggestions([]);
        setFromError('');
        setFromLoading(false);
      }
      if (side === 'to') {
        if (toAbortRef.current) toAbortRef.current.abort();
        setToSuggestions([]);
        setToError('');
        setToLoading(false);
      }
      return;
    }

    // 1. Instant client-side cache check
    const cached = placesService.getCachedPlaces(q, 'airport');
    if (cached && Array.isArray(cached.results) && cached.results.length > 0) {
      if (side === 'from') {
        if (fromAbortRef.current) fromAbortRef.current.abort();
        setFromSuggestions(cached.results);
        setFromError('');
        setFromLoading(false);
      }
      if (side === 'to') {
        if (toAbortRef.current) toAbortRef.current.abort();
        setToSuggestions(cached.results);
        setToError('');
        setToLoading(false);
      }
      return;
    }

    // 2. Abort previous stale in-flight request for this field
    if (side === 'from') {
      if (fromAbortRef.current) fromAbortRef.current.abort();
      fromAbortRef.current = new AbortController();
    } else {
      if (toAbortRef.current) toAbortRef.current.abort();
      toAbortRef.current = new AbortController();
    }
    const currentSignal = side === 'from' ? fromAbortRef.current.signal : toAbortRef.current.signal;

    if (side === 'from') {
      setFromLoading(true);
      setFromError('');
    }
    if (side === 'to') {
      setToLoading(true);
      setToError('');
    }

    try {
      const result = await placesService.searchPlaces(q, 'airport', { signal: currentSignal });
      if (currentSignal.aborted) return;

      const remoteList = Array.isArray(result?.results) ? result.results : [];
      if (remoteList.length > 0) {
        if (side === 'from') setFromSuggestions(remoteList);
        if (side === 'to') setToSuggestions(remoteList);
      }
    } catch (err) {
      // Ignore canceled/aborted stale requests
      if (err?.name === 'CanceledError' || err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      console.warn('Airport search background sync error:', err.message);
      // Only show error if no local suggestions exist
      if (!hasLocalMatches) {
        const errMsg = err?.response?.data?.message || err?.message || 'Failed to search airports';
        if (side === 'from') { setFromSuggestions([]); setFromError(errMsg); }
        if (side === 'to') { setToSuggestions([]); setToError(errMsg); }
      }
    } finally {
      if (!currentSignal.aborted) {
        if (side === 'from') setFromLoading(false);
        if (side === 'to') setToLoading(false);
      }
    }
  };

  const selectAirport = (choice, side) => {
    const code = (choice.iataCode || choice.code || (String(choice.name || '').match(/\(([A-Z]{3})\)/)?.[1] || '')).toUpperCase();
    const addressParts = String(choice.address || choice.city || choice.country || '').split(',').map(p => p.trim()).filter(Boolean);
    const cityName = choice.city || addressParts[0] || '';
    const countryName = choice.country || addressParts[addressParts.length - 1] || '';
    const airportName = choice.displayName || choice.name || '';

    if (side === 'from' && toAirport?.code && code === toAirport.code) {
      setSearchFeedback('Origin and destination cannot be the same airport');
      return;
    }
    if (side === 'to' && fromAirport?.code && code === fromAirport.code) {
      setSearchFeedback('Destination and origin cannot be the same airport');
      return;
    }
    setSearchFeedback('');

    const selected = {
      code,
      id: choice.id,
      name: airportName,
      city: cityName,
      country: countryName,
    };

    if (side === 'from') {
      setFlightFrom(cityName || code || airportName);
      setFromAirport(selected);
      setFromSuggestions([]);
      setFromShow(false);
      setFromHighlightedIndex(-1);
    }

    if (side === 'to') {
      setFlightTo(cityName || code || airportName);
      setToAirport(selected);
      setToSuggestions([]);
      setToShow(false);
      setToHighlightedIndex(-1);
    }
  };

  const handleFromChange = (e) => {
    const value = e.target.value.toUpperCase();
    setFlightFrom(value);
    setFromAirport(null);
    setFromShow(true);
    setToShow(false);
    setFromHighlightedIndex(-1);
    updateFromDropdownPosition();
    if (fromTimer.current) clearTimeout(fromTimer.current);

    const clean = value.trim();
    if (!clean) {
      if (fromAbortRef.current) fromAbortRef.current.abort();
      setFromSuggestions([]);
      setFromError('');
      setFromLoading(false);
      return;
    }

    // 1. Instant local matching (0ms)
    const localMatches = placesService.matchLocalAirports(clean);
    if (localMatches.length > 0) {
      setFromSuggestions(localMatches);
      setFromError('');
    }

    // 2. Instant cache check if previously enriched
    const cached = placesService.getCachedPlaces(clean, 'airport');
    if (cached && Array.isArray(cached.results) && cached.results.length > 0) {
      if (fromAbortRef.current) fromAbortRef.current.abort();
      setFromSuggestions(cached.results);
      setFromError('');
      setFromLoading(false);
      return;
    }

    // 3. Asynchronous server enrichment with 180ms debounce
    fromTimer.current = setTimeout(() => airportLookup(clean, 'from', localMatches.length > 0), 180);
  };

  const handleToChange = (e) => {
    const value = e.target.value.toUpperCase();
    setFlightTo(value);
    setToAirport(null);
    setToShow(true);
    setFromShow(false);
    setToHighlightedIndex(-1);
    updateToDropdownPosition();
    if (toTimer.current) clearTimeout(toTimer.current);

    const clean = value.trim();
    if (!clean) {
      if (toAbortRef.current) toAbortRef.current.abort();
      setToSuggestions([]);
      setToError('');
      setToLoading(false);
      return;
    }

    // 1. Instant local matching (0ms)
    const localMatches = placesService.matchLocalAirports(clean);
    if (localMatches.length > 0) {
      setToSuggestions(localMatches);
      setToError('');
    }

    // 2. Instant cache check if previously enriched
    const cached = placesService.getCachedPlaces(clean, 'airport');
    if (cached && Array.isArray(cached.results) && cached.results.length > 0) {
      if (toAbortRef.current) toAbortRef.current.abort();
      setToSuggestions(cached.results);
      setToError('');
      setToLoading(false);
      return;
    }

    // 3. Asynchronous server enrichment with 180ms debounce
    toTimer.current = setTimeout(() => airportLookup(clean, 'to', localMatches.length > 0), 180);
  };

  const handleDepChange = (e) => {
    const value = e.target.value;
    setFlightDep(value);
    if (tripType === 'roundtrip' && flightRet && value && flightRet <= value) {
      setFlightRet('');
    }
  };

  const hotelDestLookup = async (query) => {
    const q = String(query || '').trim();
    if (!q || q.length < 2) {
      setHotelDestSuggestions([]);
      setHotelDestError('');
      return;
    }

    setHotelDestLoading(true);
    setHotelDestError('');

    try {
      const result = await placesService.searchPlaces(q, 'city');
      const mapped = Array.isArray(result?.results) ? result.results : [];
      setHotelDestSuggestions(mapped);
    } catch (err) {
      console.error('Hotel destination search error', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Failed to search destinations';
      setHotelDestSuggestions([]);
      setHotelDestError(errMsg);
    } finally {
      setHotelDestLoading(false);
    }
  };

  const handleHotelDestChange = (e) => {
    const value = e.target.value;
    setHotelDest(value);
    setSelectedHotelDest(null);
    setHotelDestError('');
    setSearchFeedback('');
    setHotelDestHighlightedIndex(-1);
    if (hotelDestTimer.current) clearTimeout(hotelDestTimer.current);
    if (!value || value.trim().length < 2) {
      setHotelDestSuggestions([]);
      setHotelDestShow(false);
      return;
    }
    setHotelDestShow(true);
    setHotelDestLoading(true);
    hotelDestTimer.current = setTimeout(() => hotelDestLookup(value), 350);
  };

  const selectHotelDest = (choice) => {
    setHotelDest(choice.name);
    setSelectedHotelDest(choice);
    setHotelDestSuggestions([]);
    setHotelDestHighlightedIndex(-1);
    setHotelDestError('');
    setHotelDestShow(false);
  };

  const handleRetChange = (e) => {
    const value = e.target.value;
    if (tripType === 'roundtrip' && flightDep && value && value <= flightDep) {
      setFlightRet('');
      return;
    }
    setFlightRet(tripType === 'roundtrip' ? value : '');
  };

  // Children handling
  const handleFlightChildrenChange = (newCount) => {
    setChildren(newCount);
    setFlightChildAges(prev => {
      const next = [...prev];
      if (newCount > next.length) {
        while (next.length < newCount) next.push(5); // default age
      } else {
        next.length = newCount;
      }
      return next;
    });
  };

  const handleFlightChildAgeChange = (index, age) => {
    setFlightChildAges(prev => {
      const next = [...prev];
      next[index] = age;
      return next;
    });
  };

  const handleHotelChildrenChange = (newCount) => {
    setHotelChildren(newCount);
    setHotelChildAges(prev => {
      const next = [...prev];
      if (newCount > next.length) {
        while (next.length < newCount) next.push(5);
      } else {
        next.length = newCount;
      }
      return next;
    });
  };

  const handleHotelChildAgeChange = (index, age) => {
    setHotelChildAges(prev => {
      const next = [...prev];
      next[index] = age;
      return next;
    });
  };

  const handleHotelInChange = (e) => {
    const val = e.target.value;
    setHotelIn(val);
    if (hotelOut && val >= hotelOut) setHotelOut('');
  };

  const handleHotelOutChange = (e) => {
    const val = e.target.value;
    setHotelOut(val);
  };

  const clearSearchSelection = () => {
    setFlightFrom('');
    setFlightTo('');
    setFlightDep('');
    setFlightRet('');
    setTripType('oneway');
    setFromAirport(null);
    setToAirport(null);
    setAdults(1);
    setChildren(0);
    setInfants(0);
    setCabinClass('Economy');
    setSpecialFare('Regular');
    setFlightChildAges([]);
    setHotelDest('');
    setSelectedHotelDest(null);
    setHotelDestSuggestions([]);
    setHotelDestError('');
    setHotelDestShow(false);
    setSearchFeedback('Search values cleared');
  };

  const handleSearchFlight = () => {
    const fromCode = (fromAirport?.code || (flightFrom.trim().length === 3 ? flightFrom.trim().toUpperCase() : '')).trim();
    const toCode = (toAirport?.code || (flightTo.trim().length === 3 ? flightTo.trim().toUpperCase() : '')).trim();
    const depDate = flightDep;
    console.log('[DEBUG handleSearchFlight] fromCode:', fromCode, 'toCode:', toCode, 'depDate:', depDate, 'tripType:', tripType);

    if (!fromCode || !toCode) {
      setSearchFeedback('Choose both origin and destination airports');
      return;
    }
    if (fromCode === toCode) {
      setSearchFeedback('Origin and destination must differ');
      return;
    }
    if (!depDate) {
      setSearchFeedback('Select a departure date');
      return;
    }
    if (tripType === 'roundtrip' && (!flightRet || flightRet <= depDate)) {
      setSearchFeedback('Select a valid return date for round trip');
      return;
    }

    setSearchFeedback('');
    let query = `/flights?from=${encodeURIComponent(fromCode)}&to=${encodeURIComponent(toCode)}&date=${encodeURIComponent(depDate)}`;
    if (tripType === 'roundtrip') query += `&returnDate=${encodeURIComponent(flightRet)}`;
    query += `&adults=${adults}&children=${children}&infants=${infants}&class=${encodeURIComponent(cabinClass)}&fare=${encodeURIComponent(specialFare)}`;
    if (children > 0) query += `&childAges=${flightChildAges.join(',')}`;
    
    resetSearchTransition();
    setIsSearching(true);
    setSearchType('flights');
    navTimerRef.current = setTimeout(() => {
      navTimerRef.current = null;
      if (!isMountedRef.current) return;
      setIsSearching(false);
      setSearchType('');
      if (onSearch) {
        onSearch(query);
      } else {
        navigate(query);
      }
    }, 100);
  };

  const handleSearchHotel = () => {
    const destName = (selectedHotelDest?.name || hotelDest).trim();
    if (!destName) {
      setSearchFeedback('Select a destination');
      return;
    }
    if (!hotelIn) {
      setSearchFeedback('Select a check-in date');
      return;
    }
    if (!hotelOut) {
      setSearchFeedback('Select a check-out date');
      return;
    }
    if (hotelOut <= hotelIn) {
      setSearchFeedback('Check-out must be after check-in');
      return;
    }

    setSearchFeedback('');
    let query = `/hotels?search=${encodeURIComponent(destName)}&in=${encodeURIComponent(hotelIn)}&out=${encodeURIComponent(hotelOut)}`;
    query += `&adults=${hotelAdults}&children=${hotelChildren}&rooms=${hotelRooms}`;
    if (hotelChildren > 0) query += `&childAges=${hotelChildAges.join(',')}`;
    
    resetSearchTransition();
    setIsSearching(true);
    setSearchType('hotels');
    navTimerRef.current = setTimeout(() => {
      navTimerRef.current = null;
      if (!isMountedRef.current) return;
      setIsSearching(false);
      setSearchType('');
      if (onSearch) {
        onSearch(query);
      } else {
        navigate(query);
      }
    }, 100);
  };

  const specialFares = ['Regular', 'Student', 'Armed Forces', 'Senior Citizen', 'Doctors & Nurses'];
  const cabinClasses = ['Economy', 'Premium Economy', 'Business', 'First'];

  return (
    <div className={`w-full relative z-10 transition-colors bg-surface border-theme-border rounded-b-xl shadow-lg`}>
      <div className={`relative bg-surface flex-1 w-full p-4 md:p-5 rounded-b-xl`}>
        {activeTab === 'flights' && (
          <>
            {!isCompact && (
              <div className="flex gap-6 mb-5">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input type="radio" name="tripType" aria-label={t('dashboard.search.oneWay')} checked={tripType === 'oneway'} onChange={() => { setTripType('oneway'); setFlightRet(''); }} className="text-brand-600 border-theme-border focus:ring-brand-600 bg-transparent" />
                  <span className="text-sm font-bold text-primary transition-colors">{t('dashboard.search.oneWay')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input type="radio" name="tripType" aria-label={t('dashboard.search.roundTrip')} checked={tripType === 'roundtrip'} onChange={() => setTripType('roundtrip')} className="text-brand-600 border-theme-border focus:ring-brand-600 bg-transparent" />
                  <span className="text-sm font-bold text-primary transition-colors">{t('dashboard.search.roundTrip')}</span>
                </label>
              </div>
            )}

            <div className={`flex flex-col lg:flex-row rounded-xl border border-theme-border divide-y lg:divide-y-0 lg:divide-x divide-theme-border relative bg-surface transition-colors w-full ${isCompact ? 'shadow-sm items-center h-[56px]' : ''}`}>
              <div ref={fromContainerRef} className={`flex-[1.2] min-w-0 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer group relative rounded-t-xl lg:rounded-l-xl lg:rounded-tr-none ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 xl:p-4'} ${fromShow ? 'z-30' : 'z-10'}`}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 shrink-0 text-brand-600 dark:text-brand-400"/> {t('dashboard.search.from')}</label>
                <input
                  id="flightFrom"
                  type="text"
                  value={flightFrom}
                  onChange={handleFromChange}
                  onFocus={() => {
                    setFromShow(true);
                    setToShow(false);
                    updateFromDropdownPosition();
                    const clean = (flightFrom || '').trim();
                    if (clean) {
                      const localMatches = placesService.matchLocalAirports(clean);
                      if (localMatches.length > 0) setFromSuggestions(localMatches);
                      airportLookup(clean, 'from', localMatches.length > 0);
                    }
                  }}
                  onBlur={() => setTimeout(() => setFromShow(false), 250)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      if (!fromShow) { setFromShow(true); setFromHighlightedIndex(0); return; }
                      setFromHighlightedIndex((prev) => (prev < fromSuggestions.length - 1 ? prev + 1 : 0));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      if (!fromShow) { setFromShow(true); return; }
                      setFromHighlightedIndex((prev) => (prev > 0 ? prev - 1 : fromSuggestions.length - 1));
                    } else if (e.key === 'Enter') {
                      if (fromShow && fromSuggestions.length > 0) {
                        e.preventDefault();
                        const targetIdx = fromHighlightedIndex >= 0 ? fromHighlightedIndex : 0;
                        if (fromSuggestions[targetIdx]) {
                          selectAirport(fromSuggestions[targetIdx], 'from');
                        }
                      }
                    } else if (e.key === 'Escape') {
                      setFromShow(false);
                      setFromHighlightedIndex(-1);
                    }
                  }}
                  className={`w-full font-black text-primary leading-none mb-1 border-none p-0 focus:ring-0 outline-none bg-transparent uppercase placeholder:text-muted/60 truncate ${isCompact ? 'text-base' : 'text-lg xl:text-xl'}`}
                  placeholder={t('dashboard.search.fromPlaceholder')}
                />
                {!isCompact && <div className="text-xs font-medium text-secondary truncate">{fromAirport ? `${fromAirport.name || fromAirport.city} (${fromAirport.code})` : t('dashboard.search.fromPlaceholder')}</div>}
              </div>

              <div ref={toContainerRef} className={`flex-[1.2] min-w-0 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer group relative ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 xl:p-4'} ${toShow ? 'z-30' : 'z-10'}`}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 shrink-0 text-brand-600 dark:text-brand-400"/> {t('dashboard.search.to')}</label>
                <input
                  id="flightTo"
                  type="text"
                  value={flightTo}
                  onChange={handleToChange}
                  onFocus={() => {
                    setToShow(true);
                    setFromShow(false);
                    updateToDropdownPosition();
                    const clean = (flightTo || '').trim();
                    if (clean) {
                      const localMatches = placesService.matchLocalAirports(clean);
                      if (localMatches.length > 0) setToSuggestions(localMatches);
                      airportLookup(clean, 'to', localMatches.length > 0);
                    }
                  }}
                  onBlur={() => setTimeout(() => setToShow(false), 250)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      if (!toShow) { setToShow(true); setToHighlightedIndex(0); return; }
                      setToHighlightedIndex((prev) => (prev < toSuggestions.length - 1 ? prev + 1 : 0));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      if (!toShow) { setToShow(true); return; }
                      setToHighlightedIndex((prev) => (prev > 0 ? prev - 1 : toSuggestions.length - 1));
                    } else if (e.key === 'Enter') {
                      if (toShow && toSuggestions.length > 0) {
                        e.preventDefault();
                        const targetIdx = toHighlightedIndex >= 0 ? toHighlightedIndex : 0;
                        if (toSuggestions[targetIdx]) {
                          selectAirport(toSuggestions[targetIdx], 'to');
                        }
                      }
                    } else if (e.key === 'Escape') {
                      setToShow(false);
                      setToHighlightedIndex(-1);
                    }
                  }}
                  className={`w-full font-black text-primary leading-none mb-1 border-none p-0 focus:ring-0 outline-none bg-transparent uppercase placeholder:text-muted/60 truncate ${isCompact ? 'text-base' : 'text-lg xl:text-xl'}`}
                  placeholder={t('dashboard.search.toPlaceholder')}
                />
                {!isCompact && <div className="text-xs font-medium text-secondary truncate">{toAirport ? `${toAirport.name || toAirport.city} (${toAirport.code})` : t('dashboard.search.toPlaceholder')}</div>}
              </div>

              <div className={`flex-1 min-w-0 hover:bg-elevated/60 transition-colors cursor-pointer group ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 xl:p-4'}`}>
                <label htmlFor="flightDep" className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><Calendar className="w-3.5 h-3.5 shrink-0 text-brand-600 dark:text-brand-400"/> {t('dashboard.search.date')}</label>
                <input id="flightDep" aria-label={t('dashboard.search.date')} type="date" min={todayIso()} value={flightDep} onChange={handleDepChange} className={`w-full font-black text-primary leading-none mb-1 border-none p-0 focus:ring-0 outline-none bg-transparent cursor-pointer min-w-0 ${isCompact ? 'text-base' : 'text-base xl:text-lg'}`} />
              </div>

              <div className={`flex-1 min-w-0 hover:bg-elevated/60 transition-colors cursor-pointer group ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 xl:p-4'}`}>
                <label htmlFor="flightRet" className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><Calendar className="w-3.5 h-3.5 shrink-0 text-brand-600 dark:text-brand-400"/> {t('dashboard.search.returnDate')}</label>
                <input id="flightRet" aria-label={t('dashboard.search.returnDate')} ref={returnDateInputRef} type="date" min={flightDep || todayIso()} value={flightRet} onChange={handleRetChange} onClick={() => { if (tripType === 'roundtrip') returnDateInputRef.current?.showPicker?.(); }} disabled={tripType === 'oneway'} placeholder={t('dashboard.search.addReturn')} className={`w-full font-black text-primary leading-none mb-1 border-none p-0 focus:ring-0 outline-none bg-transparent disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer min-w-0 ${isCompact ? 'text-base' : 'text-base xl:text-lg'}`} />
              </div>

              {/* TRAVELLERS POPOVER */}
              <div className={`flex-1 min-w-0 hover:bg-elevated/60 transition-colors group relative cursor-pointer ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 xl:p-4'}`} onClick={() => { setShowTravelers(!showTravelers); setShowCabinClass(false); }}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><Users className="w-3 h-3 shrink-0"/> {t('common.travelers')}</label>
                <div className="flex items-center justify-between gap-1 mt-1 min-w-0">
                  <div className={`font-black text-primary truncate leading-none ${isCompact ? 'text-base' : 'text-base xl:text-lg'}`}>{adults + children + infants} {!isCompact && <span className="text-xs xl:text-sm font-semibold">{adults + children + infants > 1 ? t('common.travelers') : t('common.traveler')}</span>}</div>
                  <ChevronDown className="w-4 h-4 text-muted shrink-0" />
                </div>
                {showTravelers && (
                  <div className="absolute z-40 top-full mt-2 w-[calc(100vw-32px)] md:w-72 bg-surface border border-theme-border rounded-xl shadow-xl p-5 left-0 md:left-auto md:right-0 lg:left-0" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <div className="font-bold text-sm text-primary">Adults</div>
                        <div className="text-xs text-secondary">12+ yrs</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button type="button" disabled={adults <= 1} onClick={() => { setAdults(a => a - 1); if (infants > adults - 1) setInfants(adults - 1); }} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">-</button>
                        <span className="font-bold w-4 text-center text-primary">{adults}</span>
                        <button type="button" disabled={adults >= 9} onClick={() => setAdults(a => a + 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">+</button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mb-3">
                      <div>
                        <div className="font-bold text-sm text-primary">Children</div>
                        <div className="text-xs text-secondary">2-11 yrs</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button type="button" disabled={children <= 0} onClick={() => handleFlightChildrenChange(children - 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">-</button>
                        <span className="font-bold w-4 text-center text-primary">{children}</span>
                        <button type="button" disabled={children >= 9} onClick={() => handleFlightChildrenChange(children + 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">+</button>
                      </div>
                    </div>
                    {children > 0 && (
                      <div className="mb-4 pl-3 border-l-2 border-theme-border space-y-3">
                        {flightChildAges.map((age, idx) => (
                          <div key={idx} className="flex justify-between items-center">
                            <span className="text-xs font-semibold text-secondary">Child {idx + 1} Age</span>
                            <select value={age} onChange={(e) => handleFlightChildAgeChange(idx, parseInt(e.target.value))} className="text-xs border border-theme-border rounded p-1.5 bg-surface text-primary outline-none focus:ring-1 focus:ring-brand-500">
                              {[...Array(10)].map((_, i) => <option key={i+2} value={i+2}>{i+2} yrs</option>)}
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex justify-between items-center mb-5">
                      <div>
                        <div className="font-bold text-sm text-primary">Infants</div>
                        <div className="text-xs text-secondary">Under 2 yrs</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button type="button" disabled={infants <= 0} onClick={() => setInfants(i => i - 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">-</button>
                        <span className="font-bold w-4 text-center text-primary">{infants}</span>
                        <button type="button" disabled={infants >= adults} onClick={() => setInfants(i => i + 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">+</button>
                      </div>
                    </div>
                    <Button className="w-full" size="sm" onClick={(e) => { e.stopPropagation(); setShowTravelers(false); }}>Apply</Button>
                  </div>
                )}
              </div>

              {/* CABIN CLASS POPOVER */}
              <div className={`flex-1 min-w-0 hover:bg-elevated/60 transition-colors group relative cursor-pointer rounded-b-xl lg:rounded-r-xl lg:rounded-bl-none ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 xl:p-4'}`} onClick={() => { setShowCabinClass(!showCabinClass); setShowTravelers(false); }}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1">{t('dashboard.search.class')}</label>
                <div className="flex items-center justify-between gap-1 mt-1 min-w-0">
                  <div className={`font-black text-primary truncate leading-none ${isCompact ? 'text-base' : 'text-base xl:text-lg'}`}>{cabinClass}</div>
                  <ChevronDown className="w-4 h-4 text-muted shrink-0" />
                </div>
                {showCabinClass && (
                  <div className="absolute z-40 top-full mt-2 w-48 bg-surface border border-theme-border rounded-xl shadow-xl p-2 right-0 lg:left-0" onClick={e => e.stopPropagation()}>
                    {cabinClasses.map(cls => (
                      <div key={cls} onClick={(e) => { e.stopPropagation(); setCabinClass(cls); setShowCabinClass(false); }} className={`px-3 py-2 text-sm font-semibold cursor-pointer rounded-md flex items-center justify-between transition-colors ${cabinClass === cls ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300' : 'text-secondary hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}>
                        {cls} {cabinClass === cls && <Check className="w-4 h-4" />}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {isCompact && (
                <div className="p-1.5 shrink-0 h-full flex items-center">
                  <Button onClick={handleSearchFlight} className="h-full px-5 py-0 rounded-lg shadow text-sm font-bold uppercase tracking-widest bg-brand-600 hover:bg-brand-700 text-white flex items-center">
                    Search
                  </Button>
                </div>
              )}
            </div>

            {/* PORTAL DROPDOWNS FOR FROM AND TO (Prevents clipping by hero or any parent overflow) */}
            {fromShow && createPortal(
              <div
                data-testid="from-airport-dropdown"
                style={fromDropdownStyle}
                className="bg-surface border border-theme-border rounded-xl shadow-2xl overflow-y-auto"
                onMouseDown={(e) => e.stopPropagation()}
              >
                {/* Subtle non-blocking background progress bar when updating */}
                {fromLoading && fromSuggestions.length > 0 && (
                  <div className="h-0.5 w-full bg-brand-500 animate-pulse" />
                )}

                {fromLoading && fromSuggestions.length === 0 ? (
                  <div className="px-4 py-4 flex items-center gap-2 text-sm font-semibold text-secondary">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Searching airports...
                  </div>
                ) : fromError && fromSuggestions.length === 0 ? (
                  <div className="px-4 py-4 flex items-center gap-2 text-sm font-bold text-red-500">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> {fromError}
                  </div>
                ) : fromSuggestions.length === 0 ? (
                  <div className="px-4 py-4 text-sm font-semibold text-secondary">No airports found</div>
                ) : (
                  <ul className="divide-y divide-theme-border">
                    {fromSuggestions.map((opt, idx) => {
                      const code = (opt.iataCode || opt.code || (String(opt.name || '').match(/\(([A-Z]{3})\)/)?.[1] || '')).toUpperCase();
                      const isOpposite = Boolean(toAirport?.code && code === toAirport.code);
                      const isHighlighted = idx === fromHighlightedIndex;
                      return (
                        <li
                          key={opt.id || idx}
                          className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                            isOpposite
                              ? 'opacity-40 cursor-not-allowed bg-slate-50/50 dark:bg-slate-900/30'
                              : isHighlighted
                              ? 'bg-brand-50 dark:bg-brand-950/60 ring-1 ring-inset ring-brand-500/30 text-brand-900 dark:text-brand-100 cursor-pointer'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer'
                          }`}
                          onMouseEnter={() => {
                            if (!isOpposite) setFromHighlightedIndex(idx);
                          }}
                          onMouseDown={(e) => {
                            if (isOpposite) return;
                            e.preventDefault();
                            selectAirport(opt, 'from');
                          }}
                          onClick={(e) => {
                            if (isOpposite) return;
                            e.preventDefault();
                            selectAirport(opt, 'from');
                          }}
                        >
                          <MapPin className="w-4 h-4 text-brand-600 mt-1 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="font-black text-primary text-sm truncate flex items-center justify-between gap-2">
                              <span>{opt.displayName || opt.name}</span>
                              {isOpposite && (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded">
                                  Selected as Destination
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-medium text-secondary flex justify-between items-center gap-4 mt-0.5">
                              <span className="truncate">{opt.address}</span>
                              {code && (
                                <span className="text-brand-600 bg-brand-50 dark:bg-brand-950/40 px-1.5 py-0.5 rounded text-[11px] font-black uppercase shrink-0">
                                  {code}
                                </span>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>,
              document.body
            )}

            {toShow && createPortal(
              <div
                data-testid="to-airport-dropdown"
                style={toDropdownStyle}
                className="bg-surface border border-theme-border rounded-xl shadow-2xl overflow-y-auto"
                onMouseDown={(e) => e.stopPropagation()}
              >
                {/* Subtle non-blocking background progress bar when updating */}
                {toLoading && toSuggestions.length > 0 && (
                  <div className="h-0.5 w-full bg-brand-500 animate-pulse" />
                )}

                {toLoading && toSuggestions.length === 0 ? (
                  <div className="px-4 py-4 flex items-center gap-2 text-sm font-semibold text-secondary">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Searching airports...
                  </div>
                ) : toError && toSuggestions.length === 0 ? (
                  <div className="px-4 py-4 flex items-center gap-2 text-sm font-bold text-red-500">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> {toError}
                  </div>
                ) : toSuggestions.length === 0 ? (
                  <div className="px-4 py-4 text-sm font-semibold text-secondary">No airports found</div>
                ) : (
                  <ul className="divide-y divide-theme-border">
                    {toSuggestions.map((opt, idx) => {
                      const code = (opt.iataCode || opt.code || (String(opt.name || '').match(/\(([A-Z]{3})\)/)?.[1] || '')).toUpperCase();
                      const isOpposite = Boolean(fromAirport?.code && code === fromAirport.code);
                      const isHighlighted = idx === toHighlightedIndex;
                      return (
                        <li
                          key={opt.id || idx}
                          className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                            isOpposite
                              ? 'opacity-40 cursor-not-allowed bg-slate-50/50 dark:bg-slate-900/30'
                              : isHighlighted
                              ? 'bg-brand-50 dark:bg-brand-950/60 ring-1 ring-inset ring-brand-500/30 text-brand-900 dark:text-brand-100 cursor-pointer'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer'
                          }`}
                          onMouseEnter={() => {
                            if (!isOpposite) setToHighlightedIndex(idx);
                          }}
                          onMouseDown={(e) => {
                            if (isOpposite) return;
                            e.preventDefault();
                            selectAirport(opt, 'to');
                          }}
                          onClick={(e) => {
                            if (isOpposite) return;
                            e.preventDefault();
                            selectAirport(opt, 'to');
                          }}
                        >
                          <MapPin className="w-4 h-4 text-brand-600 mt-1 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="font-black text-primary text-sm truncate flex items-center justify-between gap-2">
                              <span>{opt.displayName || opt.name}</span>
                              {isOpposite && (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded">
                                  Selected as Origin
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-medium text-secondary flex justify-between items-center gap-4 mt-0.5">
                              <span className="truncate">{opt.address}</span>
                              {code && (
                                <span className="text-brand-600 bg-brand-50 dark:bg-brand-950/40 px-1.5 py-0.5 rounded text-[11px] font-black uppercase shrink-0">
                                  {code}
                                </span>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>,
              document.body
            )}

            {!isCompact && (
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted shrink-0">Special Fares:</span>
                    <div className="flex items-center gap-2">
                      {specialFares.map(fare => (
                        <button key={fare} onClick={() => setSpecialFare(fare)} className={`px-3.5 py-1.5 text-xs font-bold rounded-full border transition-colors shrink-0 ${specialFare === fare ? 'bg-primary text-page border-primary dark:bg-slate-200 dark:text-slate-900' : 'bg-transparent text-secondary border-theme-border hover:border-slate-400 dark:hover:border-slate-500'}`}>
                          {fare}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <button type="button" onClick={clearSearchSelection} className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-brand-600 hover:text-brand-700 transition-colors">
                      Clear Selection
                    </button>
                    {searchFeedback && <div className="text-xs font-bold text-red-500 animate-fade-in">{searchFeedback}</div>}
                  </div>
                </div>
                <div className="shrink-0 w-full md:w-auto">
                  <Button id="searchFlightsBtn" onClick={handleSearchFlight} className="w-full md:w-auto font-black text-base px-10 py-3 rounded-xl shadow uppercase tracking-widest hover:-translate-y-0.5 transition-all bg-brand-600 hover:bg-brand-700 text-white">
                    <div className="flex items-center justify-center gap-2">
                      <Search className="w-5 h-5" /> {t('dashboard.search.button')}
                    </div>
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'hotels' && (
          <>
            <div className={`flex flex-col lg:flex-row rounded-xl border border-theme-border divide-y lg:divide-y-0 lg:divide-x divide-theme-border relative bg-surface w-full ${isCompact ? 'shadow-sm items-center h-[56px]' : ''}`}>
              <div 
                ref={hotelDestContainerRef}
                className={`flex-[1.5] hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer group relative rounded-t-xl lg:rounded-l-xl lg:rounded-tr-none ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 md:p-4'}`}
              >
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><MapPin className="w-3 h-3"/> {t('dashboard.search.destination')}</label>
                <input 
                  id="hotelDest" 
                  type="text" 
                  value={hotelDest} 
                  onChange={handleHotelDestChange} 
                  onFocus={() => { if (hotelDest.trim().length >= 2) setHotelDestShow(true); }}
                  onBlur={() => setTimeout(() => setHotelDestShow(false), 250)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      if (!hotelDestShow) { setHotelDestShow(true); setHotelDestHighlightedIndex(0); return; }
                      setHotelDestHighlightedIndex((prev) => (prev < hotelDestSuggestions.length - 1 ? prev + 1 : 0));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      if (!hotelDestShow) { setHotelDestShow(true); return; }
                      setHotelDestHighlightedIndex((prev) => (prev > 0 ? prev - 1 : hotelDestSuggestions.length - 1));
                    } else if (e.key === 'Enter') {
                      e.preventDefault();
                      if (hotelDestShow && hotelDestSuggestions.length > 0) {
                        const target = hotelDestHighlightedIndex >= 0
                          ? hotelDestSuggestions[hotelDestHighlightedIndex]
                          : (hotelDestSuggestions.find(s => s.name.toLowerCase() === hotelDest.trim().toLowerCase()) || hotelDestSuggestions[0]);
                        if (target) {
                          selectHotelDest(target);
                        }
                      } else {
                        handleSearchHotel();
                      }
                    } else if (e.key === 'Escape') {
                      setHotelDestShow(false);
                      setHotelDestHighlightedIndex(-1);
                    }
                  }}
                  className={`w-full font-black text-primary leading-none mb-1 border-none p-0 focus:ring-0 outline-none bg-transparent placeholder-slate-300 dark:placeholder-slate-700 ${isCompact ? 'text-base' : 'text-xl'}`} 
                  placeholder="WHERE TO?" 
                />
                {!isCompact && <div className="text-xs font-medium text-secondary truncate">{selectedHotelDest?.address || selectedHotelDest?.name || 'City or Hotel Name'}</div>}
              </div>

              {hotelDestShow && createPortal(
                <div 
                  data-testid="hotel-dest-dropdown" 
                  style={hotelDestDropdownStyle}
                  className="bg-surface border border-theme-border rounded-xl shadow-2xl overflow-y-auto"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  {hotelDestLoading ? (
                    <div className="px-4 py-4 flex items-center gap-2 text-sm font-bold text-secondary">
                      <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Searching destinations...
                    </div>
                  ) : hotelDestError ? (
                    <div className="px-4 py-4 flex items-center gap-2 text-sm font-bold text-red-500">
                      <AlertTriangle className="w-4 h-4 shrink-0" /> {hotelDestError}
                    </div>
                  ) : hotelDestSuggestions.length === 0 ? (
                    <div className="px-4 py-4 text-sm font-bold text-secondary">No destinations found</div>
                  ) : (
                    <ul data-testid="hotel-dest-list" className="divide-y divide-theme-border">
                      {hotelDestSuggestions.map((opt, idx) => (
                        <li
                          key={opt.id || idx}
                          data-testid={`hotel-dest-opt-${idx}`}
                          className={`px-4 py-3 cursor-pointer flex items-start gap-3 transition-colors ${
                            idx === hotelDestHighlightedIndex
                              ? 'bg-brand-50 dark:bg-brand-950/60 ring-1 ring-inset ring-brand-500/30 text-brand-900 dark:text-brand-100'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                          onMouseEnter={() => setHotelDestHighlightedIndex(idx)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectHotelDest(opt);
                          }}
                        >
                          <MapPin className="w-4 h-4 text-brand-600 mt-1 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="font-black text-primary text-sm truncate">{opt.name}</div>
                            <div className="text-xs font-medium text-secondary truncate">{opt.address}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>,
                document.body
              )}

              <div className={`flex-1 hover:bg-elevated/60 transition-colors cursor-pointer group ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 md:p-4'}`}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><Calendar className="w-3 h-3"/> {t('common.checkIn')}</label>
                <input id="hotelIn" type="date" min={todayIso()} value={hotelIn} onChange={handleHotelInChange} className={`w-full font-black text-primary leading-none mb-1 border-none p-0 focus:ring-0 outline-none bg-transparent cursor-pointer ${isCompact ? 'text-base' : 'text-lg'}`} />
              </div>

              <div className={`flex-1 hover:bg-elevated/60 transition-colors cursor-pointer group ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 md:p-4'}`}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><Calendar className="w-3 h-3"/> {t('common.checkOut')}</label>
                <input id="hotelOut" type="date" min={hotelIn || todayIso()} value={hotelOut} onChange={handleHotelOutChange} className={`w-full font-black text-primary leading-none mb-1 border-none p-0 focus:ring-0 outline-none bg-transparent cursor-pointer disabled:opacity-30 ${isCompact ? 'text-base' : 'text-lg'}`} disabled={!hotelIn} />
              </div>

              <div className={`flex-[1.2] hover:bg-elevated/60 transition-colors cursor-pointer group relative rounded-b-xl lg:rounded-r-xl lg:rounded-bl-none ${isCompact ? 'px-4 flex flex-col justify-center h-full' : 'p-3 md:p-4'}`} onClick={() => setShowHotelGuests(!showHotelGuests)}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><Users className="w-3 h-3"/> {t('dashboard.search.guestsRooms')}</label>
                <div className="flex items-center justify-between mt-1">
                  <div className={`font-black text-primary truncate leading-none ${isCompact ? 'text-base' : 'text-lg'}`}>
                    {hotelAdults + hotelChildren} {!isCompact && <><span className="text-sm font-semibold">Guest{hotelAdults + hotelChildren > 1 ? 's' : ''},</span> {hotelRooms} <span className="text-sm font-semibold">Room{hotelRooms > 1 ? 's' : ''}</span></>}
                  </div>
                  <ChevronDown className="w-4 h-4 text-muted" />
                </div>
                {showHotelGuests && (
                  <div className="absolute z-40 top-full mt-2 w-[calc(100vw-32px)] md:w-72 bg-surface border border-theme-border rounded-xl shadow-xl p-5 right-0" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <div className="font-bold text-sm text-primary">Rooms</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button type="button" disabled={hotelRooms <= 1} onClick={() => setHotelRooms(r => r - 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">-</button>
                        <span className="font-bold w-4 text-center text-primary">{hotelRooms}</span>
                        <button type="button" disabled={hotelRooms >= 9} onClick={() => setHotelRooms(r => r + 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">+</button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <div className="font-bold text-sm text-primary">Adults</div>
                        <div className="text-xs text-secondary">12+ yrs</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button type="button" disabled={hotelAdults <= 1} onClick={() => setHotelAdults(a => a - 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">-</button>
                        <span className="font-bold w-4 text-center text-primary">{hotelAdults}</span>
                        <button type="button" disabled={hotelAdults >= 14} onClick={() => setHotelAdults(a => a + 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">+</button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mb-3">
                      <div>
                        <div className="font-bold text-sm text-primary">Children</div>
                        <div className="text-xs text-secondary">0-11 yrs</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button type="button" disabled={hotelChildren <= 0} onClick={() => handleHotelChildrenChange(hotelChildren - 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">-</button>
                        <span className="font-bold w-4 text-center text-primary">{hotelChildren}</span>
                        <button type="button" disabled={hotelChildren >= 9} onClick={() => handleHotelChildrenChange(hotelChildren + 1)} className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-30 text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">+</button>
                      </div>
                    </div>
                    {hotelChildren > 0 && (
                      <div className="mb-4 pl-3 border-l-2 border-theme-border space-y-3">
                        {hotelChildAges.map((age, idx) => (
                          <div key={idx} className="flex justify-between items-center">
                            <span className="text-xs font-semibold text-secondary">Child {idx + 1} Age</span>
                            <select value={age} onChange={(e) => handleHotelChildAgeChange(idx, parseInt(e.target.value))} className="text-xs border border-theme-border rounded p-1.5 bg-surface text-primary outline-none focus:ring-1 focus:ring-brand-500">
                              {[...Array(12)].map((_, i) => <option key={i} value={i}>{i === 0 ? '< 1' : i} yrs</option>)}
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                    <Button className="w-full" size="sm" onClick={(e) => { e.stopPropagation(); setShowHotelGuests(false); }}>Apply</Button>
                  </div>
                )}
              </div>

              {isCompact && (
                <div className="p-1.5 shrink-0 h-full flex items-center">
                  <Button onClick={handleSearchHotel} className="h-full px-5 py-0 rounded-lg shadow text-sm font-bold uppercase tracking-widest bg-brand-600 hover:bg-brand-700 text-white flex items-center">
                    Search
                  </Button>
                </div>
              )}
            </div>

            {!isCompact && (
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mt-4">
                <div className="flex-1">
                  {searchFeedback && <div className="text-xs font-bold text-red-500 animate-fade-in">{searchFeedback}</div>}
                </div>
                <div className="shrink-0 w-full md:w-auto">
                  <Button id="searchHotelsBtn" onClick={handleSearchHotel} className="w-full md:w-auto font-black text-base px-10 py-3 rounded-xl shadow uppercase tracking-widest hover:-translate-y-0.5 transition-all bg-brand-600 hover:bg-brand-700 text-white">
                    <div className="flex items-center justify-center gap-2">
                      <Search className="w-5 h-5" /> {t('dashboard.search.hotels')}
                    </div>
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'packages' && (
          <>
            <div className={`flex flex-col md:flex-row rounded-xl border border-theme-border bg-surface relative items-center w-full`}>
              <div className={`flex-1 w-full hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer group rounded-xl p-4 md:p-6`}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><MapPin className="w-3 h-3"/> Where do you want to holiday?</label>
                <input type="text" id="packageDestination" value={packageDestination} onChange={(e) => setPackageDestination(e.target.value)} placeholder="e.g. Maldives, Swiss Alps, Dubai" className={`w-full font-black text-primary border-none p-0 focus:ring-0 placeholder:text-slate-300 dark:placeholder-slate-700 outline-none bg-transparent text-2xl`} />
              </div>
            </div>
            <div className="flex flex-col md:flex-row md:items-center justify-end gap-4 mt-4">
              <div className="shrink-0 w-full md:w-auto">
                <Button onClick={() => {
                  resetSearchTransition();
                  const q = packageDestination.trim();
                  navigate(q ? `/packages?search=${encodeURIComponent(q)}` : '/packages');
                }} className="w-full md:w-auto font-black text-base px-10 py-3 rounded-xl shadow uppercase tracking-widest hover:-translate-y-0.5 transition-all bg-brand-600 hover:bg-brand-700 text-white">
                  <div className="flex items-center justify-center gap-2">
                    {t('dashboard.packages.button')}
                  </div>
                </Button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'explore' && (
          <>
            <div className={`flex flex-col md:flex-row rounded-xl border border-theme-border bg-surface relative items-center w-full`}>
              <div className={`flex-1 w-full hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer group rounded-xl p-4 md:p-6`}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><MapPin className="w-3 h-3"/> Discover new destinations</label>
                <input
                  type="text"
                  value={exploreQuery}
                  onChange={(e) => setExploreQuery(e.target.value)}
                  placeholder="Anywhere in the world"
                  className={`w-full font-black text-primary border-none p-0 focus:ring-0 placeholder:text-slate-300 dark:placeholder-slate-700 outline-none bg-transparent text-2xl`}
                />
              </div>
            </div>
            <div className="flex flex-col md:flex-row md:items-center justify-end gap-4 mt-4">
              <div className="shrink-0 w-full md:w-auto">
                <Button onClick={() => {
                  const q = exploreQuery.trim();
                  navigate(q ? `/explore?search=${encodeURIComponent(q)}` : '/explore');
                }} className="w-full md:w-auto font-black text-base px-10 py-3 rounded-xl shadow uppercase tracking-widest hover:-translate-y-0.5 transition-all bg-brand-600 hover:bg-brand-700 text-white">
                  <div className="flex items-center justify-center gap-2">
                    {t('dashboard.explore.button')}
                  </div>
                </Button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'plan' && (
          <>
            <div className={`flex flex-col md:flex-row rounded-xl border border-theme-border bg-surface relative items-center w-full ${isCompact ? 'shadow-sm h-[56px]' : ''}`}>
              <div className={`flex-1 w-full hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer group rounded-xl ${isCompact ? 'px-6 flex flex-col justify-center h-full' : 'p-4 md:p-6'}`}>
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted group-hover:text-primary mb-1 flex items-center gap-1"><MapPin className="w-3 h-3"/> Where do you want to go?</label>
                <input type="text" id="planDestination" value={planDestination} onChange={(e) => setPlanDestination(e.target.value)} placeholder="e.g. Bali, Paris, Tokyo" className={`w-full font-black text-primary border-none p-0 focus:ring-0 placeholder:text-slate-300 dark:placeholder-slate-700 outline-none bg-transparent ${isCompact ? 'text-lg' : 'text-2xl'}`} />
              </div>
              
              {isCompact && (
                <div className="p-1.5 shrink-0 h-full flex items-center">
                  <Button onClick={() => {
                    resetSearchTransition();
                    navigate('/plan', { state: { destination: planDestination.trim() } });
                  }} className="h-full px-5 py-0 rounded-lg shadow text-sm font-bold uppercase tracking-widest bg-brand-600 hover:bg-brand-700 text-white flex items-center">
                    Start Planning
                  </Button>
                </div>
              )}
            </div>

            {!isCompact && (
              <div className="flex flex-col md:flex-row md:items-center justify-end gap-4 mt-4">
                <div className="shrink-0 w-full md:w-auto">
                  <Button onClick={() => {
                    resetSearchTransition();
                    navigate('/plan', { state: { destination: planDestination.trim() } });
                  }} className="w-full md:w-auto font-black text-base px-10 py-3 rounded-xl shadow uppercase tracking-widest hover:-translate-y-0.5 transition-all bg-brand-600 hover:bg-brand-700 text-white">
                    <div className="flex items-center justify-center gap-2">
                      <MapPin className="w-4 h-4" /> {t('dashboard.plan.button')}
                    </div>
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Loading Overlay (portaled to document.body so ancestor transforms never clip/trap it over booking tabs) */}
      {isSearching && (searchType === 'flights' || searchType === 'hotels') && activeTab === searchType && typeof document !== 'undefined' && createPortal(
        <div
          role="status"
          aria-live="polite"
          data-testid="search-transition-overlay"
          className="fixed inset-0 z-[999] bg-page/80 backdrop-blur-sm flex flex-col items-center justify-center"
        >
          <div className="bg-surface p-8 rounded-2xl shadow-2xl border border-theme-border flex flex-col items-center text-center max-w-sm w-full mx-4 animate-fade-in">
            {searchType === 'flights' && (
              <>
                <div className="w-16 h-16 bg-brand-50 dark:bg-brand-950/60 rounded-full flex items-center justify-center mb-4 text-brand-600 dark:text-brand-400">
                  <Plane className="w-8 h-8 motion-safe:animate-bounce" />
                </div>
                <h3 className="text-xl font-black text-primary mb-2">Hold on, we're fetching flights for you</h3>
                <p className="text-sm font-semibold text-secondary">Comparing hundreds of airlines...</p>
              </>
            )}
            {searchType === 'hotels' && (
              <>
                <div className="w-16 h-16 bg-brand-50 dark:bg-brand-950/60 rounded-full flex items-center justify-center mb-4 text-brand-600 dark:text-brand-400">
                  <Hotel className="w-8 h-8 motion-safe:animate-bounce" />
                </div>
                <h3 className="text-xl font-black text-primary mb-2">Hold on, we're fetching hotels for you</h3>
                <p className="text-sm font-semibold text-secondary">Finding the best rooms at great prices...</p>
              </>
            )}
            <div className="w-full max-w-xs h-1.5 overflow-hidden rounded-full bg-elevated mt-6">
              <div className="h-full w-full rounded-full bg-brand-500/70 motion-safe:animate-pulse" />
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
