import React, { useState, useEffect, useRef } from "react";
import "./App.css";

const DESTINATION_TYPES = [
  { label: "Beach", icon: "🏖️" },
  { label: "Mountain", icon: "🏔️" },
  { label: "Nature", icon: "🌿" },
  { label: "Wildlife", icon: "🦁" },
  { label: "Adventure", icon: "🧗" },
  { label: "Heritage", icon: "🏛️" },
  { label: "Religious", icon: "🕉️" },
  { label: "Luxury", icon: "✨" },
  { label: "City", icon: "🏙️" },
  { label: "Cultural", icon: "🎭" },
];

const TRAVEL_TYPES = [
  { label: "Couple", icon: "💑", desc: "Romantic & couple getaways" },
  { label: "Friends", icon: "👥", desc: "Fun, group & party trips" },
  { label: "Family", icon: "👨‍👩‍👧‍👦", desc: "Safe, scenic family travel" },
  { label: "Solo", icon: "🎒", desc: "Backpacking & solo discovery" },
  { label: "Adventure", icon: "🧗", desc: "Thrill & outdoor activities" },
  { label: "Honeymoon", icon: "💍", desc: "Intimate honeymoon destinations" },
  { label: "Religious", icon: "🕊️", desc: "Spiritual pilgrimage places" },
  { label: "Business", icon: "💼", desc: "Short business & leisure trips" },
];

const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:5000").replace(/\/+$/, "");

function App() {
  // Default values all 0 / empty
  const [budget, setBudget] = useState(0);
  const [interest, setInterest] = useState("");
  const [duration, setDuration] = useState(0);
  const [travelType, setTravelType] = useState("");

  // UI state
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Selected destination & Gemini API details
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [detailsData, setDetailsData] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsTab, setDetailsTab] = useState("hotels"); // 'hotels' | 'restaurants' | 'attractions' | 'overview'

  // Default sorted by closest to entered budget
  const [sortBy, setSortBy] = useState("closest_budget");

  const searchBoxRef = useRef(null);
  const resultsRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setActiveDropdown(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close modal on Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setSelectedDestination(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Fetch Gemini API Destination Details when modal opens
  useEffect(() => {
    if (!selectedDestination) {
      setDetailsData(null);
      return;
    }

    setDetailsLoading(true);
    setDetailsTab("hotels");

    fetch(`${API_URL}/destination-details`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        destination_name: selectedDestination.destination_name,
        country: selectedDestination.country,
        budget: selectedDestination.estimated_cost,
        travel_type: selectedDestination.suitable_for,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setDetailsData(data);
      })
      .catch((err) => {
        console.error("Gemini API details error:", err);
      })
      .finally(() => {
        setDetailsLoading(false);
      });
  }, [selectedDestination]);

  // Search handler
  const handleSearch = async () => {
    setActiveDropdown(null);
    setError(null);

    if (budget <= 0) {
      setError("Please enter your budget greater than ₹0.");
      setActiveDropdown("budget");
      return;
    }
    if (!interest) {
      setError("Please select a destination type / interest.");
      setActiveDropdown("interest");
      return;
    }
    if (duration <= 0) {
      setError("Please select trip duration (at least 1 day).");
      setActiveDropdown("duration");
      return;
    }
    if (!travelType) {
      setError("Please choose who’s coming along.");
      setActiveDropdown("travelType");
      return;
    }

    setLoading(true);
    setHasSearched(true);

    try {
      const res = await fetch(`${API_URL}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget: Number(budget),
          interest,
          duration: Number(duration),
          travel_type: travelType,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned error (${res.status})`);
      }

      const data = await res.json();
      setRecommendations(data.recommendations || []);

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setError(err.message || "Failed to fetch recommendations from backend.");
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  };

  // Sort logic (Closest to entered budget first)
  const sortedItems = [...recommendations].sort((a, b) => {
    if (sortBy === "closest_budget") {
      const diffA = Math.abs(budget - a.estimated_cost);
      const diffB = Math.abs(budget - b.estimated_cost);
      if (diffA !== diffB) return diffA - diffB;
      return b.estimated_cost - a.estimated_cost;
    }
    if (sortBy === "cost_asc") return a.estimated_cost - b.estimated_cost;
    if (sortBy === "cost_desc") return b.estimated_cost - a.estimated_cost;
    if (sortBy === "score_desc") return b.recommendation_score - a.recommendation_score;
    if (sortBy === "rating_desc") return b.rating - a.rating;
    if (sortBy === "duration_asc") return a.duration - b.duration;
    return 0;
  });

  return (
    <div className="mmt-page">
      {/* Top Navbar */}
      <nav className="mmt-navbar">
        <div className="mmt-nav-inner">
          <div className="mmt-brand">
            <span className="mmt-brand-logo">SmartTrip</span>
            <span className="mmt-brand-sub">Holiday Recommendations</span>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="mmt-hero">
        <div className="mmt-hero-content">
          <h1 className="mmt-hero-heading">Explore Where to Travel Next</h1>
          <p className="mmt-hero-sub">Tell us your budget. We’ll find your ‘take me there’ moment.</p>

          {/* MMT Floating Search Card */}
          <div className="mmt-search-card" ref={searchBoxRef}>
            {/* Main Segmented Input Fields */}
            <div className="mmt-fields-row">
              {/* FIELD 1: YOUR BUDGET */}
              <div
                className={`mmt-field ${activeDropdown === "budget" ? "active" : ""}`}
                onClick={() => setActiveDropdown(activeDropdown === "budget" ? null : "budget")}
              >
                <span className="mmt-field-label">YOUR BUDGET</span>
                <span className="mmt-field-value">
                  {budget > 0 ? `₹${Number(budget).toLocaleString("en-IN")}` : "₹ 0"}
                </span>
                <span className="mmt-field-sub">
                  {budget > 0 ? "Total Trip Budget" : "Click to enter budget"}
                </span>

                {/* Popover */}
                {activeDropdown === "budget" && (
                  <div className="mmt-popover" onClick={(e) => e.stopPropagation()}>
                    <div className="mmt-popover-title">Enter Your Budget (INR)</div>
                    <div className="mmt-input-wrap">
                      <span className="mmt-currency">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        placeholder="e.g. 50000"
                        value={budget === 0 ? "" : budget}
                        onChange={(e) => setBudget(Number(e.target.value) || 0)}
                        className="mmt-number-input"
                        autoFocus
                      />
                    </div>
                    <div className="mmt-preset-label">Quick Suggestions:</div>
                    <div className="mmt-quick-pills">
                      {[15000, 25000, 35000, 50000, 75000, 100000].map((amt) => (
                        <button
                          type="button"
                          key={amt}
                          className={`mmt-pill ${budget === amt ? "selected" : ""}`}
                          onClick={() => {
                            setBudget(amt);
                            setActiveDropdown("interest");
                          }}
                        >
                          ₹{amt.toLocaleString("en-IN")}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* FIELD 2: INTEREST */}
              <div
                className={`mmt-field ${activeDropdown === "interest" ? "active" : ""}`}
                onClick={() => setActiveDropdown(activeDropdown === "interest" ? null : "interest")}
              >
                <span className="mmt-field-label">INTEREST / TYPE</span>
                <span className="mmt-field-value">
                  {interest || "Select Interest"}
                </span>
                <span className="mmt-field-sub">
                  {interest ? "Destination Category" : "e.g. Beach, Mountain..."}
                </span>

                {/* Popover */}
                {activeDropdown === "interest" && (
                  <div className="mmt-popover mmt-popover-wide" onClick={(e) => e.stopPropagation()}>
                    <div className="mmt-popover-title">Select Destination Type</div>
                    <div className="mmt-grid-picker">
                      {DESTINATION_TYPES.map((d) => (
                        <button
                          type="button"
                          key={d.label}
                          className={`mmt-picker-card ${interest === d.label ? "selected" : ""}`}
                          onClick={() => {
                            setInterest(d.label);
                            setActiveDropdown("duration");
                          }}
                        >
                          <span className="mmt-picker-icon">{d.icon}</span>
                          <span className="mmt-picker-text">{d.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* FIELD 3: DURATION */}
              <div
                className={`mmt-field ${activeDropdown === "duration" ? "active" : ""}`}
                onClick={() => setActiveDropdown(activeDropdown === "duration" ? null : "duration")}
              >
                <span className="mmt-field-label">DURATION</span>
                <span className="mmt-field-value">
                  {duration > 0 ? `${duration} ${duration === 1 ? "Day" : "Days"}` : "0 Days"}
                </span>
                <span className="mmt-field-sub">
                  {duration > 0 ? "Trip Length" : "Click to select days"}
                </span>

                {/* Popover */}
                {activeDropdown === "duration" && (
                  <div className="mmt-popover" onClick={(e) => e.stopPropagation()}>
                    <div className="mmt-popover-title">Trip Duration (Days)</div>
                    <div className="mmt-stepper-box">
                      <button
                        type="button"
                        className="mmt-step-btn"
                        onClick={() => setDuration(Math.max(0, duration - 1))}
                        disabled={duration <= 0}
                      >
                        –
                      </button>
                      <div className="mmt-step-display">
                        <span className="mmt-step-num">{duration}</span>
                        <span className="mmt-step-label">{duration === 1 ? "Day" : "Days"}</span>
                      </div>
                      <button
                        type="button"
                        className="mmt-step-btn"
                        onClick={() => setDuration(duration + 1)}
                      >
                        +
                      </button>
                    </div>

                    <div className="mmt-preset-label">Common Trip Durations:</div>
                    <div className="mmt-quick-pills">
                      {[3, 4, 5, 6, 7, 10].map((d) => (
                        <button
                          type="button"
                          key={d}
                          className={`mmt-pill ${duration === d ? "selected" : ""}`}
                          onClick={() => {
                            setDuration(d);
                            setActiveDropdown("travelType");
                          }}
                        >
                          {d} Days
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* FIELD 4: WHO'S COMING ALONG? */}
              <div
                className={`mmt-field ${activeDropdown === "travelType" ? "active" : ""}`}
                onClick={() => setActiveDropdown(activeDropdown === "travelType" ? null : "travelType")}
              >
                <span className="mmt-field-label">WHO’S COMING ALONG?</span>
                <span className="mmt-field-value">
                  {travelType || "Select Style"}
                </span>
                <span className="mmt-field-sub">
                  {travelType ? "Travel Group" : "Couple, Solo, Friends..."}
                </span>

                {/* Popover */}
                {activeDropdown === "travelType" && (
                  <div className="mmt-popover mmt-popover-wide" onClick={(e) => e.stopPropagation()}>
                    <div className="mmt-popover-title">Select Who’s Coming Along</div>
                    <div className="mmt-list-picker">
                      {TRAVEL_TYPES.map((t) => (
                        <div
                          key={t.label}
                          className={`mmt-list-row ${travelType === t.label ? "selected" : ""}`}
                          onClick={() => {
                            setTravelType(t.label);
                            setActiveDropdown(null);
                          }}
                        >
                          <span className="mmt-list-icon">{t.icon}</span>
                          <div>
                            <div className="mmt-list-name">{t.label}</div>
                            <div className="mmt-list-desc">{t.desc}</div>
                          </div>
                          {travelType === t.label && <span className="mmt-check">✓</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Error banner if validation fails */}
            {error && (
              <div className="mmt-inline-error">
                <span>⚠️</span> {error}
              </div>
            )}

            {/* MMT Floating FIND MY GETAWAY Button */}
            <div className="mmt-search-btn-wrap">
              <button
                type="button"
                className="mmt-search-btn"
                onClick={handleSearch}
                disabled={loading}
              >
                {loading ? "FINDING YOUR GETAWAY..." : "FIND MY GETAWAY"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Results Section */}
      <section className="mmt-results-section" ref={resultsRef}>
        {!hasSearched ? (
          <div className="mmt-pre-search">
            <div className="mmt-pre-icon">🗺️</div>
            <h2>Your destination recommendations will appear here</h2>
            <p>Select your budget, interest, duration, and who’s coming along above, then click <strong>FIND MY GETAWAY</strong>.</p>
          </div>
        ) : (
          <div className="mmt-results-container">
            <div className="mmt-results-header">
              <div>
                <h2 className="mmt-results-title">Recommended Destinations</h2>
                <div className="mmt-results-subline">We found these escapes for you ✈️</div>
                <div className="mmt-active-summary">
                  <span>₹{budget.toLocaleString("en-IN")} max</span> &bull;{" "}
                  <span>{duration} Days</span> &bull;{" "}
                  <span>{interest}</span> &bull;{" "}
                  <span>{travelType}</span>
                </div>
              </div>

              {sortedItems.length > 0 && (
                <div className="mmt-sort-wrap">
                  <label>Sort by:</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="mmt-sort-dropdown"
                  >
                    <option value="closest_budget">Closest to My Budget (Highest to Lowest)</option>
                    <option value="cost_asc">Budget: Lowest First</option>
                    <option value="cost_desc">Budget: Highest First</option>
                    <option value="score_desc">Best Algorithm Match</option>
                    <option value="rating_desc">Rating: High to Low</option>
                    <option value="duration_asc">Duration: Shortest</option>
                  </select>
                </div>
              )}
            </div>

            {sortedItems.length === 0 && !loading && (
              <div className="mmt-no-results">
                <div className="mmt-pre-icon">🏖️</div>
                <h3>No destinations match this criteria</h3>
                <p>
                  We couldn't find destinations under <strong>₹{budget.toLocaleString("en-IN")}</strong> and{" "}
                  <strong>{duration} days</strong> for <strong>{interest}</strong> suitable for{" "}
                  <strong>{travelType}</strong>.
                </p>
                <div className="mmt-no-results-actions">
                  <button
                    className="mmt-btn-retry"
                    onClick={() => {
                      setBudget(budget + 20000);
                      setTimeout(handleSearch, 50);
                    }}
                  >
                    Increase Budget (+₹20k) & Search
                  </button>
                  <button
                    className="mmt-btn-retry secondary"
                    onClick={() => {
                      setDuration(Math.max(duration + 2, 6));
                      setTimeout(handleSearch, 50);
                    }}
                  >
                    Increase Duration (+2 Days) & Search
                  </button>
                </div>
              </div>
            )}

            {/* MMT Result Cards */}
            <div className="mmt-cards-grid">
              {sortedItems.map((dest, i) => {
                const activities = (dest.activities || "")
                  .split(",")
                  .map((a) => a.trim())
                  .filter(Boolean);

                return (
                  <div key={i} className="mmt-dest-card">
                    <div className="mmt-dest-card-main">
                      {/* Left: Destination Info */}
                      <div className="mmt-dest-info">
                        <div className="mmt-dest-header">
                          <h3 className="mmt-dest-name">{dest.destination_name}</h3>
                          <span className="mmt-dest-country">📍 {dest.country}</span>
                        </div>

                        <div className="mmt-dest-badges">
                          <span className="mmt-tag-type">{dest.destination_type}</span>
                          <span className="mmt-tag-style">Best for {dest.suitable_for}</span>
                        </div>

                        <div className="mmt-dest-activities">
                          <span className="mmt-act-label">Top Activities:</span>
                          <div className="mmt-act-pills">
                            {activities.slice(0, 4).map((act, aIdx) => (
                              <span key={aIdx} className="mmt-act-pill">
                                {act}
                              </span>
                            ))}
                            {activities.length > 4 && (
                              <span className="mmt-act-more">+{activities.length - 4} more</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Middle: Duration & Rating */}
                      <div className="mmt-dest-stats">
                        <div className="mmt-stat-box">
                          <span className="mmt-stat-label">RECOMMENDED DURATION</span>
                          <span className="mmt-stat-value">{dest.duration} Days</span>
                        </div>
                        <div className="mmt-rating-box">
                          <span className="mmt-rating-badge">★ {dest.rating}</span>
                          <span className="mmt-rating-sub">Guest Rating</span>
                        </div>
                      </div>

                      {/* Right: Cost & See Details */}
                      <div className="mmt-dest-price-box">
                        <div className="mmt-price-label">ESTIMATED TRIP COST</div>
                        <div className="mmt-price-amount">
                          ₹{Number(dest.estimated_cost).toLocaleString("en-IN")}
                        </div>
                        <div className="mmt-price-sub">per person approx.</div>

                        {/* See Details Button */}
                        <button
                          type="button"
                          className="mmt-btn-details"
                          onClick={() => setSelectedDestination(dest)}
                        >
                          See Details →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Destination Details Modal with Gemini API Data */}
      {selectedDestination && (
        <div className="mmt-modal-backdrop" onClick={() => setSelectedDestination(null)}>
          <div className="mmt-modal-content" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="mmt-modal-header">
              <div>
                <span className="mmt-tag-type" style={{ marginBottom: "6px", display: "inline-block" }}>
                  {selectedDestination.destination_type}
                </span>
                <h2 className="mmt-modal-title">{selectedDestination.destination_name}</h2>
                <div className="mmt-dest-country">📍 {selectedDestination.country} &bull; ★ {selectedDestination.rating} / 5.0 Rating</div>
              </div>
              <button
                type="button"
                className="mmt-modal-close"
                onClick={() => setSelectedDestination(null)}
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* Gemini API Status Banner if awaiting key */}
            {detailsData?.status === "awaiting_api_key" && (
              <div className="mmt-api-notice-bar">
                <span>✨ <strong>Gemini API Connected:</strong> Ready for your API Key in <code>backend/recommend.py</code> (Showing structured preview)</span>
              </div>
            )}

            {/* Modal Tab Navigation */}
            <div className="mmt-modal-tabs">
              <button
                type="button"
                className={`mmt-modal-tab ${detailsTab === "hotels" ? "active" : ""}`}
                onClick={() => setDetailsTab("hotels")}
              >
                🏨 Hotels & Stays
              </button>
              <button
                type="button"
                className={`mmt-modal-tab ${detailsTab === "restaurants" ? "active" : ""}`}
                onClick={() => setDetailsTab("restaurants")}
              >
                🍽️ Nearby Restaurants
              </button>
              <button
                type="button"
                className={`mmt-modal-tab ${detailsTab === "attractions" ? "active" : ""}`}
                onClick={() => setDetailsTab("attractions")}
              >
                📍 Tourist Attractions
              </button>
              <button
                type="button"
                className={`mmt-modal-tab ${detailsTab === "overview" ? "active" : ""}`}
                onClick={() => setDetailsTab("overview")}
              >
                ℹ️ Overview & Activities
              </button>
            </div>

            {/* Modal Body */}
            <div className="mmt-modal-body">
              {detailsLoading ? (
                <div className="mmt-details-loader">
                  <div className="mmt-spinner"></div>
                  <p>Discovering hotels, restaurants and attractions with Gemini API...</p>
                </div>
              ) : (
                <>
                  {/* TAB 1: HOTELS & STAYS */}
                  {detailsTab === "hotels" && (
                    <div className="mmt-modal-tab-content">
                      <div className="mmt-tab-header">
                        <h3 className="mmt-tab-title">🏨 Recommended Hotels & Accommodations</h3>
                      </div>
                      <div className="mmt-cards-list-modal">
                        {(detailsData?.hotels || []).map((hotel, hIdx) => (
                          <div key={hIdx} className="mmt-item-card">
                            <div className="mmt-item-top">
                              <div>
                                <h4 className="mmt-item-name">{hotel.name}</h4>
                                <div className="mmt-item-address">📍 {hotel.address || "Location available"}</div>
                              </div>
                              <div className="mmt-item-rating">★ {hotel.rating || "4.5"}</div>
                            </div>
                            <div className="mmt-item-meta">
                              <span className="mmt-item-price">💰 {hotel.price_range || "Contact for pricing"}</span>
                            </div>
                            {hotel.reviews_summary && (
                              <div className="mmt-item-review">
                                💬 <em>"{hotel.reviews_summary}"</em>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: NEARBY RESTAURANTS */}
                  {detailsTab === "restaurants" && (
                    <div className="mmt-modal-tab-content">
                      <div className="mmt-tab-header">
                        <h3 className="mmt-tab-title">🍽️ Recommended Dining & Cafes</h3>
                      </div>
                      <div className="mmt-cards-list-modal">
                        {(detailsData?.restaurants || []).map((rest, rIdx) => (
                          <div key={rIdx} className="mmt-item-card">
                            <div className="mmt-item-top">
                              <div>
                                <h4 className="mmt-item-name">{rest.name}</h4>
                                <div className="mmt-item-address">📍 {rest.address || "Near destination center"}</div>
                              </div>
                              <div className="mmt-item-rating">★ {rest.rating || "4.6"}</div>
                            </div>
                            <div className="mmt-item-meta">
                              <span className="mmt-item-cuisine">🍲 {rest.cuisine}</span>
                              <span className="mmt-item-hours">⏰ {rest.opening_hours || "Open Daily"}</span>
                            </div>
                            {rest.famous_dish && (
                              <div className="mmt-item-highlight">
                                🍴 <strong>Must Try:</strong> {rest.famous_dish}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: TOURIST ATTRACTIONS */}
                  {detailsTab === "attractions" && (
                    <div className="mmt-modal-tab-content">
                      <div className="mmt-tab-header">
                        <h3 className="mmt-tab-title">📍 Top Tourist Places & Landmarks</h3>
                      </div>
                      <div className="mmt-cards-list-modal">
                        {(detailsData?.attractions || []).map((att, aIdx) => (
                          <div key={aIdx} className="mmt-item-card">
                            <div className="mmt-item-top">
                              <div>
                                <h4 className="mmt-item-name">{att.name}</h4>
                                <div className="mmt-item-address">📍 {att.address || "Scenic Landmark"}</div>
                              </div>
                              <div className="mmt-item-rating">★ {att.rating || "4.7"}</div>
                            </div>
                            <div className="mmt-item-meta">
                              <span className="mmt-item-hours">⏰ Hours: {att.opening_hours || "Open all day"}</span>
                            </div>
                            {att.highlights && (
                              <div className="mmt-item-highlight">
                                ✨ <strong>Highlights:</strong> {att.highlights}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: OVERVIEW & ACTIVITIES */}
                  {detailsTab === "overview" && (
                    <div className="mmt-modal-tab-content">
                      <div className="mmt-modal-section">
                        <div className="mmt-modal-sec-title">ℹ️ Trip Summary</div>
                        <div className="mmt-overview-grid">
                          <div className="mmt-overview-card">
                            <span className="mmt-stat-label">APPROX. COST</span>
                            <span className="mmt-stat-value" style={{ color: "#0084ff" }}>
                              ₹{Number(selectedDestination.estimated_cost).toLocaleString("en-IN")}
                            </span>
                            <span className="mmt-field-sub">per person</span>
                          </div>
                          <div className="mmt-overview-card">
                            <span className="mmt-stat-label">SUGGESTED DURATION</span>
                            <span className="mmt-stat-value">{selectedDestination.duration} Days</span>
                            <span className="mmt-field-sub">Ideal trip itinerary</span>
                          </div>
                          <div className="mmt-overview-card">
                            <span className="mmt-stat-label">IDEAL TRAVEL COMPANIONS</span>
                            <span className="mmt-stat-value" style={{ fontSize: "15px" }}>
                              {selectedDestination.suitable_for}
                            </span>
                            <span className="mmt-field-sub">Best suited for</span>
                          </div>
                        </div>
                      </div>

                      <div className="mmt-modal-section" style={{ marginTop: "18px" }}>
                        <div className="mmt-modal-sec-title">🎯 Activities from Recommendation Engine</div>
                        <div className="mmt-act-pills" style={{ marginTop: "6px" }}>
                          {(selectedDestination.activities || "").split(",").map((act, idx) => (
                            <span key={idx} className="mmt-modal-act-badge">
                              ✨ {act.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="mmt-modal-footer">
              <button
                type="button"
                className="mmt-modal-btn-close"
                onClick={() => setSelectedDestination(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
