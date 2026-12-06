import React, { useState, useEffect, useRef } from 'react';
import { useSettings } from '../context/SettingsContext';
import {
  MapPin,
  Search,
  Compass,
  ArrowRight,
  Sun,
  Mountain,
  Wine,
  Tent,
  Globe,
  Loader2,
  X,
  Sparkles,
  Wallet,
  Calendar,
  Users,
  Star,
  AlertCircle,
  SlidersHorizontal,
  Hotel,
  Route,
  RotateCcw,
} from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { placesService } from '../services/places.service';
import { dataScienceService } from '../services/dataScience.service';
import WishlistButton from '../components/ui/WishlistButton';
import { useWishlist } from '../hooks/useWishlist';

const STYLE_MAPPING = {
  'Beach Escapes': ['Goa', 'Bali', 'Phuket', 'Maldives', 'Andaman'],
  'Mountain Adventures': ['Manali', 'Kashmir', 'Shimla', 'Leh'],
  'Romantic Getaways': ['Udaipur', 'Paris', 'Bali', 'Maldives'],
  'Cultural Experiences': ['Agra', 'Jaipur', 'Varanasi', 'Delhi', 'Rome'],
  'Weekend Trips': ['Jaipur', 'Agra', 'Rishikesh', 'Delhi'],
};

const themes = [
  { name: 'Beach Escapes', icon: Sun },
  { name: 'Mountain Adventures', icon: Mountain },
  { name: 'Romantic Getaways', icon: Wine },
  { name: 'Cultural Experiences', icon: Compass },
  { name: 'Weekend Trips', icon: Tent },
];

const DESTINATION_INTERESTS = [
  'Beach',
  'Mountain',
  'Nature',
  'Wildlife',
  'Adventure',
  'Heritage',
  'Religious',
  'Luxury',
  'City',
  'Cultural',
];

const TRAVEL_STYLES = [
  'Couple',
  'Friends',
  'Family',
  'Solo',
  'Adventure',
  'Honeymoon',
  'Religious',
  'Business',
];

const BUDGET_PRESETS = [15000, 25000, 35000, 50000, 75000, 100000];

const CATEGORY_PREFILL_MAP = {
  Mountains: { interest: 'Mountain' },
  Beach: { interest: 'Beach' },
  Adventure: { interest: 'Adventure' },
  Cultural: { interest: 'Cultural' },
  Luxury: { interest: 'Luxury' },
  Nature: { interest: 'Nature' },
  Romantic: { travelType: 'Couple' },
};

export default function Explore() {
  const { formatCurrency, t } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toggleWishlist, isWishlisted, isLoading: isWishlistLoading } = useWishlist();

  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [inputValue, setInputValue] = useState(searchParams.get('search') || '');
  const [searchResults, setSearchResults] = useState([]);
  const [dbDestinations, setDbDestinations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const debounceTimer = useRef(null);

  // Personalized Weighted-Scoring Recommendation Finder state
  const [recBudget, setRecBudget] = useState(50000);
  const [recInterest, setRecInterest] = useState('');
  const [recDuration, setRecDuration] = useState(5);
  const [recTravelType, setRecTravelType] = useState('');
  const [recSortBy, setRecSortBy] = useState('score_desc');
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState(null);
  const [recHasSearched, setRecHasSearched] = useState(false);
  const [recMeta, setRecMeta] = useState(null);
  const [recommendations, setRecommendations] = useState([]);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const result = await placesService.searchPlaces('', 'city');
        const results = Array.isArray(result?.results) ? result.results : [];
        setDbDestinations(results.slice(0, 8));
      } catch (err) {
        console.warn('Failed to load destinations from backend', err);
        setDbDestinations([]);
      } finally {
        setInitialLoading(false);
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    setSearchQuery(q);
    setInputValue(q);
    if (q) {
      performSearch(q);
    } else {
      setSearchResults([]);
    }
    if (category && CATEGORY_PREFILL_MAP[category]) {
      const prefill = CATEGORY_PREFILL_MAP[category];
      if (prefill.interest) setRecInterest(prefill.interest);
      if (prefill.travelType) setRecTravelType(prefill.travelType);
    }
  }, [searchParams]);

  const performSearch = async (query) => {
    if (!query.trim()) { setSearchResults([]); return; }
    setLoading(true);
    try {
      if (STYLE_MAPPING[query]) {
        const promises = STYLE_MAPPING[query].map(city => placesService.searchPlaces(city, 'city'));
        const resultsArrays = await Promise.all(promises);
        const combined = resultsArrays.flatMap(res => Array.isArray(res?.results) ? res.results : []);
        const unique = Array.from(new Map(combined.map(item => [item.id, item])).values());
        setSearchResults(unique.slice(0, 12));
      } else {
        const result = await placesService.searchPlaces(query, 'city', { recordHistory: true });
        const results = Array.isArray(result?.results) ? result.results : [];
        setSearchResults(results);
      }
    } catch (err) {
      console.error('Search error:', err);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRecommendSubmit = async (e) => {
    e?.preventDefault();
    setRecError(null);

    const budgetNum = Number(recBudget);
    const durationNum = Number(recDuration);

    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      setRecError('Please enter a trip budget greater than ₹0.');
      return;
    }
    if (!recInterest) {
      setRecError('Please select a destination interest category.');
      return;
    }
    if (!Number.isFinite(durationNum) || durationNum <= 0 || !Number.isInteger(durationNum)) {
      setRecError('Please enter a trip duration of at least 1 whole day.');
      return;
    }
    if (!recTravelType) {
      setRecError('Please select who is traveling (Travel Style).');
      return;
    }

    setRecLoading(true);
    setRecHasSearched(true);
    try {
      const data = await dataScienceService.getRecommendations({
        budget: budgetNum,
        interest: recInterest,
        duration: durationNum,
        travelType: recTravelType,
      });
      const items = Array.isArray(data?.recommendations) ? data.recommendations : [];
      setRecommendations(items);
      setRecMeta({
        source: data?.source || 'unknown',
        isMlInference: Boolean(data?.isMlInference),
        note: data?.note || '',
        count: data?.count ?? items.length,
      });
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Recommendation service is currently unavailable.';
      setRecError(message);
      setRecommendations([]);
      setRecMeta(null);
    } finally {
      setRecLoading(false);
    }
  };

  const handleResetRecommendations = () => {
    setRecBudget(50000);
    setRecInterest('');
    setRecDuration(5);
    setRecTravelType('');
    setRecError(null);
    setRecHasSearched(false);
    setRecMeta(null);
    setRecommendations([]);
  };

  const sortedRecommendations = [...recommendations].sort((a, b) => {
    const costA = Number(a.estimated_cost ?? a.budgetINR ?? 0);
    const costB = Number(b.estimated_cost ?? b.budgetINR ?? 0);
    const scoreA = Number(a.recommendation_score ?? a.score ?? 0);
    const scoreB = Number(b.recommendation_score ?? b.score ?? 0);
    const ratingA = Number(a.rating ?? 0);
    const ratingB = Number(b.rating ?? 0);
    const durA = Number(a.duration ?? 0);
    const durB = Number(b.duration ?? 0);

    if (recSortBy === 'cost_asc') return costA - costB;
    if (recSortBy === 'cost_desc') return costB - costA;
    if (recSortBy === 'rating_desc') return ratingB - ratingA;
    if (recSortBy === 'duration_asc') return durA - durB;
    return scoreB - scoreA;
  });

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputValue(val);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      if (val.trim().length >= 2) {
        setSearchParams({ search: val.trim() });
      } else if (val.trim() === '') {
        setSearchParams({});
        setSearchResults([]);
      }
    }, 400);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (inputValue.trim()) {
      setSearchParams({ search: inputValue.trim() });
    } else {
      setSearchParams({});
      setSearchResults([]);
    }
  };

  const clearSearch = () => {
    setInputValue('');
    setSearchParams({});
    setSearchResults([]);
  };

  const displayedDestinations = searchQuery ? searchResults : dbDestinations;

  const DestinationCard = ({ dest }) => (
    <div
      onClick={() => navigate('/plan', { state: { destination: dest.name, destinationId: dest.id } })}
      className="bg-surface rounded-xl overflow-hidden border border-theme-border hover:shadow-md hover:border-brand-300 dark:hover:border-brand-700 transition-all duration-200 cursor-pointer flex flex-col group"
    >
      <div className="w-full h-48 relative overflow-hidden bg-page">
        <img
          src={dest.photo || dest.imageUrl || '/images/hotels/hotel_placeholder.svg'}
          alt={dest.name}
          loading="lazy"
          onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/hotels/hotel_placeholder.svg'; }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <span className="absolute top-2 left-2 bg-surface/90 backdrop-blur-sm text-primary text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-theme-border">
          {dest.address?.split(',').pop()?.trim() || 'Destination'}
        </span>
        <WishlistButton
          isWishlisted={isWishlisted('destination', dest.id)}
          onToggle={() => toggleWishlist('destination', dest.id)}
          loading={isWishlistLoading(dest.id)}
        />
      </div>
      <div className="p-4 flex flex-col flex-1">
        <h3 className="text-sm font-bold text-primary mb-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
          {dest.name}
        </h3>
        <p className="text-secondary line-clamp-2 text-sm font-medium mb-4 flex-1">
          {dest.description || 'Explore this amazing destination.'}
        </p>
        <div className="flex items-center justify-between mt-auto border-t border-theme-border pt-3">
          <div className="flex items-center gap-1.5 overflow-hidden">
            <MapPin className="w-3 h-3 text-muted shrink-0" />
            <span className="text-xs text-muted font-medium truncate">{dest.address}</span>
          </div>
          <span className="text-brand-600 dark:text-brand-400 text-xs font-semibold flex items-center group-hover:underline shrink-0 ml-2">
            {t('nav.explore')} <ArrowRight className="w-3 h-3 ml-1" />
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pb-14">

      {/* Header */}
      <div className="bg-surface border-b border-theme-border py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-primary mb-1">{t('explore.title')}</h1>
          <p className="text-sm text-secondary mb-6">{t('explore.subtitle')}</p>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
              <input
                type="text"
                aria-label="Search destinations"
                value={inputValue}
                onChange={handleInputChange}
                placeholder="Search for cities, countries, or regions..."
                className="w-full pl-12 pr-10 py-3 bg-input border border-theme-border rounded-xl text-primary text-sm placeholder:text-muted focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
              />
              {inputValue && (
                <button type="button" onClick={clearSearch} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-primary transition-colors">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button type="submit" className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl transition-colors shrink-0 cursor-pointer">
              {t('common.search')}
            </button>
          </form>

          {/* Clean Travel Styles Filters */}
          <div className="mt-6">
            <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-3">Browse by style</p>
            <div className="flex flex-wrap gap-2">
              {themes.map((theme) => {
                const Icon = theme.icon;
                const isActive = searchQuery === theme.name;
                return (
                  <button
                    key={theme.name}
                    onClick={() => {
                      if (isActive) clearSearch();
                      else setSearchParams({ search: theme.name });
                    }}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-full border text-sm font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-theme-border bg-surface text-secondary hover:border-brand-400 hover:text-primary'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {theme.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Personalized Destination Recommendation Finder (Weighted-Scoring Engine) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <section
          aria-labelledby="smarttrip-recommender-heading"
          className="bg-surface rounded-2xl border border-theme-border shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-brand-700 to-indigo-700 px-6 py-5 text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/15 px-2.5 py-0.5 rounded-full mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Personalized Destination Finder
              </div>
              <h2 id="smarttrip-recommender-heading" className="text-lg sm:text-xl font-bold">
                Find Destinations Tailored to Your Budget &amp; Travel Style
              </h2>
            </div>
            <span className="text-xs text-white/85 font-medium">
              Filtered &amp; weighted ranking across 1,000 curated destinations
            </span>
          </div>

          <form noValidate onSubmit={handleRecommendSubmit} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Budget */}
              <div className="space-y-2.5">
                <label htmlFor="rec-budget" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
                  <Wallet className="w-4 h-4 text-accent" />
                  Trip Budget (INR)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted">₹</span>
                  <input
                    id="rec-budget"
                    type="number"
                    min="0"
                    step="1"
                    value={recBudget}
                    onChange={(e) => setRecBudget(e.target.value)}
                    placeholder="e.g. 50000"
                    className="w-full pl-8 pr-4 py-2.5 bg-input border border-theme-border rounded-xl text-primary font-semibold text-sm focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {BUDGET_PRESETS.map((amt) => (
                    <button
                      type="button"
                      key={amt}
                      onClick={() => setRecBudget(amt)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        Number(recBudget) === amt
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-page text-secondary border-theme-border hover:border-brand-400'
                      }`}
                    >
                      ₹{amt.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div className="space-y-2.5">
                <label htmlFor="rec-duration" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
                  <Calendar className="w-4 h-4 text-accent" />
                  Max Duration (Days)
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease duration"
                    onClick={() => setRecDuration((d) => Math.max(1, Number(d || 1) - 1))}
                    className="w-10 h-10 rounded-xl border border-theme-border bg-page text-primary font-bold hover:bg-elevated transition-colors cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    id="rec-duration"
                    type="number"
                    min="1"
                    max="30"
                    value={recDuration}
                    onChange={(e) => setRecDuration(e.target.value)}
                    className="w-24 text-center py-2.5 bg-input border border-theme-border rounded-xl text-primary font-bold text-sm focus:outline-none focus:border-brand-500"
                  />
                  <button
                    type="button"
                    aria-label="Increase duration"
                    onClick={() => setRecDuration((d) => Math.min(30, Number(d || 0) + 1))}
                    className="w-10 h-10 rounded-xl border border-theme-border bg-page text-primary font-bold hover:bg-elevated transition-colors cursor-pointer"
                  >
                    +
                  </button>
                  <div className="flex gap-1.5 ml-auto">
                    {[3, 5, 7, 10].map((d) => (
                      <button
                        type="button"
                        key={d}
                        onClick={() => setRecDuration(d)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          Number(recDuration) === d
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-page text-secondary border-theme-border hover:border-brand-400'
                        }`}
                      >
                        {d}d
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Destination Interest */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
                <Compass className="w-4 h-4 text-accent" />
                Interest / Destination Category
              </div>
              <div className="flex flex-wrap gap-2">
                {DESTINATION_INTERESTS.map((item) => {
                  const selected = recInterest === item;
                  return (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setRecInterest(selected ? '' : item)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                          : 'bg-page text-secondary border-theme-border hover:border-brand-400 hover:text-primary'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Travel Type */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
                <Users className="w-4 h-4 text-accent" />
                Who&apos;s Traveling (Travel Style)
              </div>
              <div className="flex flex-wrap gap-2">
                {TRAVEL_STYLES.map((style) => {
                  const selected = recTravelType === style;
                  return (
                    <button
                      type="button"
                      key={style}
                      onClick={() => setRecTravelType(selected ? '' : style)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                          : 'bg-page text-secondary border-theme-border hover:border-brand-400 hover:text-primary'
                      }`}
                    >
                      {style}
                    </button>
                  );
                })}
              </div>
            </div>

            {recError ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{recError}</span>
                </div>
                {recHasSearched ? (
                  <button
                    type="button"
                    onClick={handleRecommendSubmit}
                    className="text-xs font-bold underline hover:no-underline cursor-pointer"
                  >
                    Retry
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-theme-border">
              <span className="text-xs text-muted">
                Rule-based weighted preference scoring (budget, duration, category, travel type, rating, popularity)
              </span>
              <div className="flex items-center gap-2">
                {recHasSearched || recInterest || recTravelType ? (
                  <button
                    type="button"
                    onClick={handleResetRecommendations}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-theme-border bg-page text-xs font-semibold text-secondary hover:text-primary hover:bg-elevated transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                ) : null}
                <Button
                  type="submit"
                  disabled={recLoading}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold inline-flex items-center gap-2"
                >
                  {recLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {recLoading ? 'Finding Matches...' : 'Recommend Destinations'}
                </Button>
              </div>
            </div>
          </form>

          {/* Recommendation Results Section */}
          {recHasSearched ? (
            <div className="border-t border-theme-border bg-page/50 px-6 py-6">
              {recLoading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loader2 className="w-7 h-7 animate-spin text-accent mb-3" />
                  <p className="text-sm font-semibold text-secondary">Scoring destinations for your preferences...</p>
                </div>
              ) : !recError && sortedRecommendations.length === 0 ? (
                <div className="text-center py-10 max-w-lg mx-auto">
                  <Globe className="w-10 h-10 text-muted/60 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-primary mb-1">No matching destinations found</h3>
                  <p className="text-xs text-secondary">
                    No curated destinations matched all four filters (budget up to ₹{Number(recBudget).toLocaleString('en-IN')},
                    up to {recDuration} days, {recInterest}, {recTravelType}). Try increasing your budget or trip duration.
                  </p>
                </div>
              ) : !recError ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-primary">
                          Top {sortedRecommendations.length} Recommended Destinations
                        </h3>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800/60">
                          {recMeta?.source === 'flask-weighted-scoring'
                            ? 'Flask Weighted-Scoring Engine'
                            : 'Database Rule-Based Fallback'}
                        </span>
                      </div>
                      {recMeta?.note ? (
                        <p className="text-xs text-muted mt-1">{recMeta.note}</p>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-muted" />
                      <select
                        aria-label="Sort recommendations"
                        value={recSortBy}
                        onChange={(e) => setRecSortBy(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-surface border border-theme-border text-xs font-semibold text-primary focus:outline-none focus:border-brand-500"
                      >
                        <option value="score_desc">Best Match Score</option>
                        <option value="cost_asc">Budget: Low to High</option>
                        <option value="cost_desc">Budget: High to Low</option>
                        <option value="rating_desc">Highest Rated</option>
                        <option value="duration_asc">Shortest Duration</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {sortedRecommendations.map((rec, idx) => {
                      const activities = Array.isArray(rec.activitiesList) && rec.activitiesList.length
                        ? rec.activitiesList
                        : String(rec.activities || '')
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                      const destTitle = rec.destination_name || rec.name;
                      const cityForHotels = String(destTitle || '').split('(')[0].trim();

                      return (
                        <article
                          key={rec.id || `${destTitle}-${idx}`}
                          className="bg-surface rounded-xl border border-theme-border p-4 flex flex-col justify-between gap-4 hover:border-brand-400 transition-colors"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="text-base font-bold text-primary">{destTitle}</h4>
                                  <span className="text-xs text-muted font-medium inline-flex items-center gap-1">
                                    <MapPin className="w-3 h-3" />
                                    {rec.country || rec.region}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                  <span className="px-2 py-0.5 rounded-md bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 text-[11px] font-semibold">
                                    {rec.destination_type || 'Destination'}
                                  </span>
                                  {rec.suitable_for ? (
                                    <span className="px-2 py-0.5 rounded-md bg-elevated text-secondary text-[11px] font-medium">
                                      Suitable: {rec.suitable_for}
                                    </span>
                                  ) : null}
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 text-[11px] font-bold">
                                  Match {Number(rec.recommendation_score ?? rec.score ?? 0).toFixed(1)}
                                </span>
                                <div className="flex items-center justify-end gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 mt-1">
                                  <Star className="w-3.5 h-3.5 fill-current" />
                                  {Number(rec.rating || 4.5).toFixed(1)}
                                </div>
                              </div>
                            </div>

                            {activities.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {activities.slice(0, 4).map((act) => (
                                  <span
                                    key={act}
                                    className="px-2 py-0.5 rounded-full bg-page border border-theme-border text-[11px] text-secondary"
                                  >
                                    {act}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </div>

                          <div className="pt-3 border-t border-theme-border flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="text-[11px] text-muted font-medium">
                                Est. Cost · {rec.duration} {rec.duration === 1 ? 'Day' : 'Days'}
                              </div>
                              <div className="text-base font-extrabold text-primary">
                                {formatCurrency(Number(rec.estimated_cost ?? rec.budgetINR ?? 0), 'INR')}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => navigate(`/hotels?search=${encodeURIComponent(cityForHotels)}`)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-theme-border bg-page text-xs font-semibold text-primary hover:bg-elevated transition-colors cursor-pointer"
                              >
                                <Hotel className="w-3.5 h-3.5" />
                                Hotels
                              </button>
                              <button
                                type="button"
                                onClick={() => navigate('/plan', { state: { destination: cityForHotels } })}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 transition-colors cursor-pointer"
                              >
                                <Route className="w-3.5 h-3.5" />
                                Plan Trip
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>

      {/* Existing Explore Curated Search Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h2 className="text-xl font-black text-primary">
              {searchQuery ? t('explore.resultsFor', { query: searchQuery }) : t('explore.curated')}
            </h2>
            <p className="text-sm font-semibold text-secondary mt-1">
              {searchQuery
                ? t('explore.foundCount', { count: displayedDestinations.length })
                : t('explore.curatedSub')}
            </p>
          </div>
          {searchQuery && (
            <button onClick={clearSearch} className="text-xs font-semibold text-brand-600 hover:underline cursor-pointer">
              {t('explore.clear')}
            </button>
          )}
        </div>

        {initialLoading || loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-accent mb-4" />
            <p className="text-sm font-bold text-muted">Searching destinations...</p>
          </div>
        ) : displayedDestinations.length === 0 ? (
          <div className="bg-surface rounded-xl border border-theme-border p-12 text-center shadow-sm max-w-2xl mx-auto mt-8">
            <Globe className="w-12 h-12 text-muted/50 mx-auto mb-4" />
            <h3 className="text-lg font-black text-primary mb-2">No destinations found</h3>
            <p className="text-secondary font-medium text-sm mb-6">Try searching for a different location or travel style.</p>
            <Button onClick={clearSearch} variant="outline" className="uppercase tracking-widest text-xs">
              Clear Search
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedDestinations.map(dest => (
              <DestinationCard key={dest.id} dest={dest} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
