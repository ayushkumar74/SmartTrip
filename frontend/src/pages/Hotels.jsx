import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { Star, MapPin, Check, Search, ShieldCheck, Hotel, Calendar, ChevronDown, Sparkles } from 'lucide-react';
import Button from '../components/ui/Button';
import { hotelService } from '../services/hotel.service';
import { placesService } from '../services/places.service';
import { Loader2, AlertTriangle } from 'lucide-react';
import WishlistButton from '../components/ui/WishlistButton';
import { useWishlist } from '../hooks/useWishlist';
import HotelImage from '../components/hotels/HotelImage';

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

const isDateOnly = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const getReviewDescriptor = (score) => {
  const numeric = Number(score);
  if (!numeric || numeric <= 0) return 'Guest Rating';
  if (numeric >= 9.0) return 'Exceptional';
  if (numeric >= 8.5) return 'Excellent';
  if (numeric >= 8.0) return 'Very Good';
  if (numeric >= 7.0) return 'Good';
  return 'Pleasant';
};

export default function Hotels() {
  const { formatCurrency, formatMoney, t } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const { toggleWishlist, isWishlisted, isLoading: isWishlistLoading } = useWishlist();
  
  const initialDest = searchParams.get('search') || '';
  const initialIn = searchParams.get('in') || '';
  const initialOut = searchParams.get('out') || '';
  const initialAdults = parseInt(searchParams.get('adults')) || 2;
  const initialChildren = parseInt(searchParams.get('children')) || 0;
  const initialRooms = parseInt(searchParams.get('rooms')) || 1;

  const effectiveIn = initialIn || tomorrowIso();
  const effectiveOut = initialOut || dayAfterTomorrowIso();
  const [dest, setDest] = useState(initialDest);
  const [selectedDestination, setSelectedDestination] = useState(initialDest ? { name: initialDest, id: null } : null);
  const [checkIn, setCheckIn] = useState(effectiveIn);
  const [checkOut, setCheckOut] = useState(effectiveOut);
  
  const [showHotelGuests, setShowHotelGuests] = useState(false);
  const [hotelAdults, setHotelAdults] = useState(initialAdults);
  const [hotelChildren, setHotelChildren] = useState(initialChildren);
  const [hotelRooms, setHotelRooms] = useState(initialRooms);
  
  const [searchQuery, setSearchQuery] = useState(initialDest);
  const [submittedSearch, setSubmittedSearch] = useState(
    initialDest && isDateOnly(effectiveIn) && isDateOnly(effectiveOut) && effectiveOut > effectiveIn
      ? { destination: initialDest, checkIn: effectiveIn, checkOut: effectiveOut, guests: initialAdults }
      : null
  );
  
  const [maxPrice, setMaxPrice] = useState(100000);
  const [minStars, setMinStars] = useState(0);
  const [sortBy, setSortBy] = useState('top');

  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationMsg, setValidationMsg] = useState('');
  const [destinationSuggestions, setDestinationSuggestions] = useState([]);
  const [destinationLoading, setDestinationLoading] = useState(false);
  const [destinationError, setDestinationError] = useState('');
  const [showDestinationSuggestions, setShowDestinationSuggestions] = useState(false);
  const [destinationHighlightedIndex, setDestinationHighlightedIndex] = useState(-1);
  const destinationTimer = useRef(null);

  useEffect(() => {
    if (!submittedSearch) return;
    const fetchHotels = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await hotelService.searchHotels(submittedSearch);
        setHotels(data.data.hotels);
      } catch {
        setError('Failed to fetch hotels. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchHotels();
  }, [submittedSearch]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const destination = params.get('search') || '';
    const nextIn = params.get('in') || tomorrowIso();
    const nextOut = params.get('out') || dayAfterTomorrowIso();
    const adults = parseInt(params.get('adults')) || 2;
    const validSearch = destination && isDateOnly(nextIn) && isDateOnly(nextOut) && nextOut > nextIn;
    setDest(destination);
    setCheckIn(nextIn);
    setCheckOut(nextOut);
    setHotelAdults(adults);
    setSearchQuery(destination);
    setSelectedDestination(destination ? { name: destination, id: null } : null);
    setSubmittedSearch(validSearch ? { destination, checkIn: nextIn, checkOut: nextOut, guests: adults } : null);
  }, [location.search]);

  const handleCheckInChange = (e) => {
    const val = e.target.value;
    setCheckIn(val);
    setSubmittedSearch(null);
    setHotels([]);
    if (checkOut && val >= checkOut) setCheckOut('');
  };

  const handleCheckOutChange = (e) => {
    const val = e.target.value;
    setSubmittedSearch(null);
    setHotels([]);
    if (val && (!isDateOnly(val) || (checkIn && val <= checkIn))) {
      setValidationMsg('Check-out must be after check-in');
      setCheckOut('');
      return;
    }
    setCheckOut(val);
    setValidationMsg('');
  };

  const handleDestinationChange = (e) => {
    const value = e.target.value;
    setDest(value);
    setSelectedDestination(null);
    setSubmittedSearch(null);
    setHotels([]);
    setValidationMsg('');
    setDestinationError('');
    setDestinationHighlightedIndex(-1);
    if (destinationTimer.current) clearTimeout(destinationTimer.current);
    if (value.trim().length < 2) {
      setDestinationSuggestions([]);
      setShowDestinationSuggestions(false);
      return;
    }

    setShowDestinationSuggestions(true);
    setDestinationLoading(true);

    destinationTimer.current = setTimeout(async () => {
      setDestinationError('');
      try {
        const result = await placesService.searchPlaces(value.trim(), 'city');
        setDestinationSuggestions(Array.isArray(result?.results) ? result.results.slice(0, 6) : []);
        setShowDestinationSuggestions(true);
      } catch (err) {
        setDestinationSuggestions([]);
        setDestinationError(err?.response?.data?.message || err?.message || 'Failed to search destinations');
        setShowDestinationSuggestions(true);
      } finally {
        setDestinationLoading(false);
      }
    }, 300);
  };

  const selectDestination = (suggestion) => {
    setDest(suggestion.name);
    setSelectedDestination(suggestion);
    setDestinationSuggestions([]);
    setShowDestinationSuggestions(false);
    setDestinationHighlightedIndex(-1);
    setValidationMsg('');
  };

  const handleSearch = () => {
    console.log('[DEBUG handleSearch Hotels] dest:', dest, 'selectedDestination:', selectedDestination, 'checkIn:', checkIn, 'checkOut:', checkOut);
    const cleanDest = dest.trim();
    if (!cleanDest) {
      setValidationMsg('Enter a destination or hotel name');
      return;
    }
    const effectiveDest = selectedDestination?.name || cleanDest;
    if (!isDateOnly(checkIn)) {
      setValidationMsg('Select a check-in date');
      return;
    }
    if (!isDateOnly(checkOut)) {
      setValidationMsg('Select a check-out date');
      return;
    }
    if (checkOut <= checkIn) {
      setValidationMsg('Check-out must be after check-in');
      return;
    }

    setValidationMsg('');
    setSelectedDestination(selectedDestination || { name: effectiveDest, id: null });
    setSearchQuery(effectiveDest);
    setSubmittedSearch({ destination: effectiveDest, checkIn, checkOut, guests: hotelAdults });
    let query = `/hotels?search=${encodeURIComponent(effectiveDest)}&in=${encodeURIComponent(checkIn)}&out=${encodeURIComponent(checkOut)}&adults=${hotelAdults}&children=${hotelChildren}&rooms=${hotelRooms}`;
    navigate(query);
  };

  // Price parsing utility
  const getHotelPrice = (hotel) => {
    return hotel.rooms?.[0]?.price || hotel.priceINR || 0;
  };

  const filteredHotels = hotels
    .filter((hotel) => {
      const p = getHotelPrice(hotel);
      return p <= maxPrice && hotel.rating >= minStars;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return getHotelPrice(a) - getHotelPrice(b);
      if (sortBy === 'rating_desc') return (b.reviewScore || b.rating || 0) - (a.reviewScore || a.rating || 0);
      return 0;
    });

  const clearFilters = () => {
    setMaxPrice(100000); // Unbounded ceiling for luxury international suites
    setMinStars(0);
  };

  return (
    <div className="bg-page min-h-screen pb-20">
      
      {/* 1. Integrated Search Header */}
      <div className="bg-surface px-4 py-4 md:px-6 shadow-sm relative z-20 border-b border-theme-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-2 bg-elevated p-2 rounded-xl border border-theme-border shadow-inner">
          <div className="flex-2 flex items-center bg-input rounded-lg px-3 py-2 cursor-pointer hover:bg-surface transition-colors border border-theme-border relative">
            <Search className="w-5 h-5 text-muted mr-2 shrink-0" />
            <input 
              id="hotelDest"
              aria-label="Destination or hotel name"
              type="text" 
              value={dest} 
              onChange={handleDestinationChange}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  if (!showDestinationSuggestions) { setShowDestinationSuggestions(true); setDestinationHighlightedIndex(0); return; }
                  setDestinationHighlightedIndex((prev) => (prev < destinationSuggestions.length - 1 ? prev + 1 : 0));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  if (!showDestinationSuggestions) { setShowDestinationSuggestions(true); return; }
                  setDestinationHighlightedIndex((prev) => (prev > 0 ? prev - 1 : destinationSuggestions.length - 1));
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  if (showDestinationSuggestions && destinationSuggestions.length > 0) {
                    const target = destinationHighlightedIndex >= 0
                      ? destinationSuggestions[destinationHighlightedIndex]
                      : (destinationSuggestions.find(s => s.name.toLowerCase() === dest.trim().toLowerCase()) || destinationSuggestions[0]);
                    if (target) {
                      selectDestination(target);
                    }
                  } else {
                    handleSearch();
                  }
                } else if (e.key === 'Escape') {
                  setShowDestinationSuggestions(false);
                  setDestinationHighlightedIndex(-1);
                }
              }}
              onFocus={() => {
                if (dest.trim().length >= 2) {
                  setShowDestinationSuggestions(true);
                  if (destinationSuggestions.length === 0 && !destinationLoading) {
                    handleDestinationChange({ target: { value: dest } });
                  }
                }
              }}
              onBlur={() => setTimeout(() => setShowDestinationSuggestions(false), 250)}
              placeholder="Destination or Hotel Name"
              className="bg-transparent border-none w-full text-primary font-black text-sm p-0 outline-none focus:ring-0 uppercase placeholder:text-muted"
            />
            {destinationLoading && <Loader2 className="w-4 h-4 animate-spin text-muted" />}
            {showDestinationSuggestions && (
              <div data-testid="hotels-page-dest-dropdown" className="absolute z-50 left-0 right-0 top-full mt-2 bg-surface border border-theme-border rounded-lg shadow-xl overflow-hidden">
                {destinationLoading ? (
                  <div className="px-4 py-3 flex items-center gap-2 text-sm font-bold text-secondary">
                    <Loader2 className="w-4 h-4 animate-spin text-muted" /> {t('common.loading')}
                  </div>
                ) : destinationError ? (
                  <div className="px-4 py-3 flex items-center gap-2 text-sm font-semibold text-red-500">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> {destinationError}
                  </div>
                ) : destinationSuggestions.length === 0 ? (
                  <div className="px-4 py-3 text-sm font-semibold text-muted">No destinations found</div>
                ) : (
                  destinationSuggestions.map((suggestion, idx) => (
                    <button
                      key={suggestion.id || idx}
                      type="button"
                      data-testid={`hotels-page-dest-opt-${idx}`}
                      onMouseEnter={() => setDestinationHighlightedIndex(idx)}
                      onMouseDown={(e) => { e.preventDefault(); selectDestination(suggestion); }}
                      className={`w-full text-left px-4 py-3 border-b border-theme-border last:border-0 transition-colors ${
                        idx === destinationHighlightedIndex ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-900 dark:text-brand-200 ring-1 ring-inset ring-brand-500/20' : 'hover:bg-elevated'
                      }`}
                    >
                      <div className="font-black text-primary text-sm">{suggestion.name}</div>
                      <div className="text-xs font-semibold text-secondary">{suggestion.address}</div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="flex-1 flex items-center bg-input rounded-lg px-3 py-2 cursor-pointer hover:bg-surface transition-colors border border-theme-border">
            <Calendar className="w-4 h-4 text-blue-600 mr-2 shrink-0" />
            <input 
              type="date" 
              aria-label="Check-in date"
              min={todayIso()}
              value={checkIn} 
              onChange={handleCheckInChange} 
              className="bg-transparent border-none w-full text-primary font-bold text-sm p-0 outline-none focus:ring-0 uppercase cursor-pointer"
            />
          </div>
          <div className="flex-1 flex items-center bg-input rounded-lg px-3 py-2 cursor-pointer hover:bg-surface transition-colors border border-theme-border">
            <Calendar className="w-4 h-4 text-blue-600 mr-2 shrink-0" />
            <input 
              type="date" 
              aria-label="Check-out date"
              min={checkIn || todayIso()}
              value={checkOut} 
              onChange={handleCheckOutChange} 
              className="bg-transparent border-none w-full text-primary font-bold text-sm p-0 outline-none focus:ring-0 uppercase cursor-pointer"
            />
          </div>
          <div className="flex-[1.2] flex items-center bg-input rounded-lg px-3 py-2 cursor-pointer hover:bg-surface transition-colors border border-theme-border relative" onClick={() => setShowHotelGuests(!showHotelGuests)}>
            <div className="flex items-center justify-between w-full">
              <div className="text-sm font-black text-primary truncate uppercase">
                {hotelAdults + hotelChildren} <span className="font-semibold">Guest{hotelAdults + hotelChildren > 1 ? 's' : ''},</span> {hotelRooms} <span className="font-semibold">Room{hotelRooms > 1 ? 's' : ''}</span>
              </div>
              <ChevronDown className="w-4 h-4 text-muted" />
            </div>
            
            {showHotelGuests && (
              <div className="absolute z-40 top-full mt-2 w-72 bg-surface border border-theme-border rounded-xl shadow-xl p-4 right-0" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-3">
                  <div className="font-bold text-sm text-primary">Rooms</div>
                  <div className="flex items-center gap-3">
                    <button type="button" disabled={hotelRooms <= 1} onClick={() => setHotelRooms(r => r - 1)} className="w-7 h-7 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-50 text-primary hover:bg-elevated">-</button>
                    <span className="font-bold w-4 text-center text-primary">{hotelRooms}</span>
                    <button type="button" disabled={hotelRooms >= 9} onClick={() => setHotelRooms(r => r + 1)} className="w-7 h-7 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-50 text-primary hover:bg-elevated">+</button>
                  </div>
                </div>
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <div className="font-bold text-sm text-primary">Adults</div>
                    <div className="text-xs text-muted">12+ yrs</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" disabled={hotelAdults <= 1} onClick={() => setHotelAdults(a => a - 1)} className="w-7 h-7 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-50 text-primary hover:bg-elevated">-</button>
                    <span className="font-bold w-4 text-center text-primary">{hotelAdults}</span>
                    <button type="button" disabled={hotelAdults >= 14} onClick={() => setHotelAdults(a => a + 1)} className="w-7 h-7 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-50 text-primary hover:bg-elevated">+</button>
                  </div>
                </div>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <div className="font-bold text-sm text-primary">Children</div>
                    <div className="text-xs text-muted">0-11 yrs</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" disabled={hotelChildren <= 0} onClick={() => setHotelChildren(c => c - 1)} className="w-7 h-7 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-50 text-primary hover:bg-elevated">-</button>
                    <span className="font-bold w-4 text-center text-primary">{hotelChildren}</span>
                    <button type="button" disabled={hotelChildren >= 9} onClick={() => setHotelChildren(c => c + 1)} className="w-7 h-7 rounded-full border border-theme-border flex items-center justify-center disabled:opacity-50 text-primary hover:bg-elevated">+</button>
                  </div>
                </div>
                <Button className="w-full bg-brand-600 text-white rounded-md hover:bg-brand-700 mt-2" size="sm" onClick={(e) => { e.stopPropagation(); setShowHotelGuests(false); }}>{t('common.save')}</Button>
              </div>
            )}
          </div>
          <button id="searchHotelsBtn" onClick={handleSearch} className="bg-brand-600 hover:bg-brand-700 text-white font-black uppercase tracking-widest text-xs px-6 py-2 rounded-lg transition-colors shadow">
            {t('common.search')}
          </button>
        </div>
        {validationMsg && <div className="max-w-6xl mx-auto mt-2 text-sm font-bold text-red-600">{validationMsg}</div>}
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex flex-col lg:flex-row gap-6">
          
          {/* 2. Filter Sidebar */}
          <div className="hidden lg:block w-64 shrink-0">
            <div className="bg-surface rounded-xl shadow-sm border border-theme-border">
              <div className="p-4 border-b border-theme-border bg-elevated rounded-t-xl flex justify-between items-center">
                <h3 className="font-black text-primary uppercase tracking-widest text-xs">Filters</h3>
                <span onClick={clearFilters} className="text-xs text-brand-600 dark:text-brand-400 font-bold cursor-pointer hover:underline">{t('common.reset').toUpperCase()}</span>
              </div>
              <div className="p-4 space-y-6">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold text-primary uppercase tracking-widest">Price Range (Night)</h4>
                  </div>
                  <div className="text-sm font-bold text-primary mb-2">Max: {formatCurrency(maxPrice, 'INR')}</div>
                  <input type="range" aria-label="Maximum price per night" min="500" max="100000" step="500" value={maxPrice} onChange={(e) => setMaxPrice(parseInt(e.target.value))} className="w-full accent-blue-600" />
                  <div className="flex justify-between text-xs font-semibold text-muted mt-2">
                    <span>{formatCurrency(500, 'INR')}</span>
                    <span>{formatCurrency(100000, 'INR')}</span>
                  </div>
                </div>
                <div className="border-t border-theme-border pt-4">
                  <h4 className="text-xs font-bold text-primary mb-3 uppercase tracking-widest">Star Rating</h4>
                  <div className="space-y-2">
                    {[5,4,3].map(star => (
                      <label key={star} className="flex items-center gap-3 cursor-pointer group">
                        <input type="checkbox" aria-label={`${star} stars and up`} checked={minStars === star} onChange={() => setMinStars(minStars === star ? 0 : star)} className="w-4 h-4 text-blue-600 rounded-sm border-theme-border" />
                        <span className="flex items-center text-sm font-semibold text-secondary group-hover:text-primary">
                          {star} <Star className="w-3 h-3 ml-1 fill-yellow-400 text-yellow-400" /> & up
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Results Container */}
          <div className="flex-1">
            <div className="bg-surface p-4 rounded-xl shadow-sm border border-theme-border flex justify-between items-center mb-4">
              <div>
                <h2 className="text-xl font-black text-primary tracking-tight">{submittedSearch ? `Properties in ${submittedSearch.destination}` : t('hotels.searchButton')}</h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-xs font-semibold text-secondary">{submittedSearch ? `${filteredHotels.length} properties found` : t('hotels.subtitle')}</p>
                  {hotels.length > 0 && (
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-full">
                      Demo Catalog
                    </span>
                  )}
                </div>
              </div>
              <select
                aria-label="Sort hotels by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs font-bold uppercase tracking-widest bg-elevated border border-theme-border rounded px-3 py-2 cursor-pointer text-primary"
              >
                <option value="top">Our Top Picks</option>
                <option value="price_asc">Price (Low to High)</option>
                <option value="rating_desc">Rating (Highest)</option>
              </select>
            </div>

            <div className="space-y-4">
              {loading ? (
                <div className="flex justify-center items-center py-20">
                  <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
                </div>
              ) : !submittedSearch ? (
                <div className="bg-surface border border-theme-border p-6 sm:p-8 rounded-2xl text-center shadow-sm">
                  <Search className="w-8 h-8 mx-auto mb-2 text-accent" />
                  <h3 className="font-black text-lg text-primary mb-1">Search for your stay</h3>
                  <p className="text-sm text-secondary mb-5">Select a destination, check-in, and check-out dates, then click Search — or explore a curated destination below:</p>
                  <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
                    {['New Delhi', 'Mumbai', 'Goa', 'Jaipur', 'Manali', 'Shimla', 'Bengaluru', 'Chennai', 'Hyderabad', 'Rishikesh'].map((city) => (
                      <button
                        key={`welcome_${city}`}
                        type="button"
                        onClick={() => {
                          setDest(city);
                          setSelectedDestination({ name: city, id: null });
                          setSearchQuery(city);
                          setSubmittedSearch({ destination: city, checkIn, checkOut, guests: hotelAdults });
                          navigate(`/hotels?search=${encodeURIComponent(city)}&in=${encodeURIComponent(checkIn)}&out=${encodeURIComponent(checkOut)}&adults=${hotelAdults}&children=${hotelChildren}&rooms=${hotelRooms}`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-elevated border border-theme-border hover:border-brand-500 text-xs font-bold text-primary hover:text-accent transition-colors cursor-pointer"
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                </div>
              ) : !isDateOnly(checkIn) || !isDateOnly(checkOut) ? (
                <div className="bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 p-6 rounded-xl text-center border border-amber-200 dark:border-amber-800/50">
                  <Calendar className="w-8 h-8 mx-auto mb-2" />
                  <h3 className="font-bold text-lg mb-1">Choose your stay dates</h3>
                  <p className="text-sm">Check-in and check-out dates are required to search hotels.</p>
                </div>
              ) : error ? (
                <div className="bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 p-6 rounded-xl text-center border border-red-200 dark:border-red-800/60">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
                  <h3 className="font-bold text-lg mb-1">Search Error</h3>
                  <p className="text-sm">{error}</p>
                </div>
              ) : filteredHotels.length === 0 ? (
                <div data-testid="hotel-empty-state" className="bg-surface rounded-2xl border border-theme-border p-8 md:p-12 text-center shadow-sm max-w-2xl mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
                    <Hotel className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-black text-primary mb-2">
                    Demo inventory unavailable for &ldquo;{submittedSearch.destination}&rdquo;
                  </h3>
                  <p className="text-secondary text-sm leading-relaxed mb-6 max-w-lg mx-auto">
                    SmartTrip is currently previewing a curated local hotel catalog. Live external Booking.com distribution partners are not connected in this demo environment, so real-time properties for this destination are not loaded.
                  </p>
                  <div className="bg-elevated border border-theme-border rounded-xl p-4 mb-6 text-left">
                    <div className="text-xs font-bold text-secondary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      Featured Demo Catalog Destinations
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['New Delhi', 'Mumbai', 'Goa', 'Jaipur', 'Manali', 'Shimla', 'Bengaluru', 'Chennai', 'Hyderabad', 'Rishikesh'].map((city) => (
                        <button
                          key={city}
                          type="button"
                          onClick={() => {
                            setDest(city);
                            setSelectedDestination({ name: city, id: null });
                            setSearchQuery(city);
                            setSubmittedSearch({ destination: city, checkIn, checkOut, guests: hotelAdults });
                            navigate(`/hotels?search=${encodeURIComponent(city)}&in=${encodeURIComponent(checkIn)}&out=${encodeURIComponent(checkOut)}&adults=${hotelAdults}&children=${hotelChildren}&rooms=${hotelRooms}`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-surface border border-theme-border hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/50 text-xs font-bold text-primary hover:text-brand-600 dark:hover:text-brand-300 transition-colors cursor-pointer"
                        >
                          {city}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Button onClick={clearFilters} className="bg-slate-800 text-white uppercase tracking-widest text-xs px-6 py-2.5 rounded-lg hover:bg-slate-900">
                    Reset Search &amp; Filters
                  </Button>
                </div>
              ) : filteredHotels.map(hotel => (
                <div key={hotel.id} className="bg-surface rounded-xl shadow-sm border border-theme-border hover:shadow-md transition-shadow flex flex-col md:flex-row overflow-hidden group">
                  
                  {/* Left: Compact Property Image */}
                  <div className="w-full md:w-[210px] h-44 md:h-auto shrink-0 relative overflow-hidden cursor-pointer">
                    <HotelImage 
                      src={hotel.images?.[0] || hotel.imageUrl} 
                      alt={hotel.name}
                      isVerified={hotel.isImageVerified}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                    />
                    {hotel.tag && (
                      <div className="absolute top-2 left-2 bg-slate-900/90 text-white px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest shadow backdrop-blur-sm">
                        {hotel.tag}
                      </div>
                    )}
                    <WishlistButton 
                      isWishlisted={isWishlisted('hotel', hotel.id)}
                      onToggle={() => toggleWishlist('hotel', hotel.id)}
                      loading={isWishlistLoading(hotel.id)}
                    />
                  </div>
                  
                  {/* Middle: Details */}
                  <div className="flex-1 p-4 flex flex-col justify-between cursor-pointer border-r border-theme-border min-w-0">
                    <div>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <div className="flex">
                          {[...Array(Math.floor(hotel.rating || 0))].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                          ))}
                        </div>
                        {hotel.highlight && (
                          <span className="bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded">
                            {hotel.highlight}
                          </span>
                        )}
                      </div>
                      
                      <h3 className="font-black text-2xl text-primary mb-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        {hotel.name}
                      </h3>
                      
                      <div className="flex items-center text-xs font-semibold text-secondary mb-3 flex-wrap gap-1">
                        <MapPin className="h-3.5 w-3.5 mr-1 text-muted shrink-0" />
                        <span className="text-brand-600 dark:text-brand-400 hover:underline truncate">{hotel.address || hotel.location}</span>
                        {(hotel.distance || hotel.distanceInfo) && (
                          <>
                            <span className="mx-1">•</span>
                            <span>{hotel.distance || hotel.distanceInfo}</span>
                          </>
                        )}
                      </div>
                      
                      <div className="bg-elevated p-3 rounded-lg border border-theme-border mb-3">
                        <h4 className="font-bold text-primary text-sm mb-1">{(hotel.rooms?.[0]?.name || hotel.roomType || 'Standard Room')}</h4>
                        <div className="flex flex-wrap gap-x-3 gap-y-1">
                          {(hotel.amenities || ['Free WiFi', 'Pool', 'Breakfast']).slice(0, 3).map(amenity => (
                            <div key={amenity} className="flex items-center text-[11px] font-semibold text-secondary">
                              <Check className="w-3 h-3 text-green-500 mr-1" /> {amenity}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      {(() => {
                        const policy = hotel.cancellation || hotel.rooms?.[0]?.cancellation;
                        if (!policy) return null;
                        const isFree = policy.toLowerCase().includes('free');
                        return isFree ? (
                          <div className="flex items-center text-xs font-bold text-green-700">
                            <ShieldCheck className="w-4 h-4 mr-1 shrink-0" /> {policy}
                          </div>
                        ) : (
                          <div className="text-xs font-bold text-muted">
                            {policy}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Right: Rigid Price & CTA Box */}
                  <div className="w-full md:w-[210px] shrink-0 bg-elevated p-5 flex flex-col justify-between">
                    <div className="flex justify-end mb-4">
                      <div className="text-right mr-3">
                        <div className="text-sm font-black text-primary">
                          {getReviewDescriptor(hotel.reviewScore || hotel.rating)}
                        </div>
                        <div className="text-[10px] font-semibold text-muted">
                          {(hotel.reviewCount || hotel.reviews) 
                            ? `${Number(hotel.reviewCount || hotel.reviews).toLocaleString()} reviews`
                            : 'Ratings unavailable'}
                        </div>
                      </div>
                      {Boolean(hotel.reviewScore || hotel.rating) && (
                        <div className="bg-blue-600 text-white font-black text-xl w-10 h-10 flex items-center justify-center rounded-lg rounded-tr-none shadow-sm">
                          {hotel.reviewScore ? Number(hotel.reviewScore).toFixed(1) : hotel.rating}
                        </div>
                      )}
                    </div>

                    <div className="text-right mt-auto">
                      <div className="text-3xl font-black text-primary leading-none mb-1">
                        {formatMoney(getHotelPrice(hotel), hotel.rooms?.[0]?.currency || 'INR')}
                      </div>
                      <div className="text-[10px] font-bold text-muted uppercase tracking-widest mb-4">
                        + Fees & Taxes at review
                      </div>
                      <Button onClick={() => navigate(`/hotels/${hotel.id}/rooms`, { state: { hotel, checkIn, checkOut, guests: `${hotelAdults + hotelChildren} Guests`, adults: hotelAdults, children: hotelChildren, rooms: hotelRooms, childAges: [] } })} className="w-full font-black rounded-lg text-xs py-3 uppercase tracking-widest shadow bg-blue-600 hover:bg-blue-700 text-white">
                        Select Room
                      </Button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
