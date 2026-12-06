# SmartTrip — Final ETP Readiness Audit Report

**Audit Date:** 2026-12-04  
**Scope:** End-to-end readiness verification, test-suite alignment, offline resilience fixes, PostgreSQL + Prisma data integrity check, and Desktop/Mobile Playwright verification without `.env` edits, destructive DB actions, or Git modifications.

---

## 1. Features Inspected

- **Authentication & Security (`auth.*`, `email.service.js`, `rateLimiter.js`, `UnifiedAuth.jsx`, `TopHeader.jsx`):** Email + Password login, Registration + Email OTP (`OTPChallenge` bcrypt-hashed single-use OTP), Phone Dev OTP flow, Google OAuth configuration & invalid-token rejection, logout flow, `authLimiter` / `otpLimiter`.
- **Flights (`flights.service.js`, `DatabaseFlightProvider.js`, `TravelportProvider.js`, `TravelSearchCard.jsx`, `FlightResults.jsx`, `FlightDetails.jsx`, `PassengerDetails.jsx`, `FlightAddons.jsx`, `BookingReview.jsx`):** Airport autocomplete, date/passenger selectors, `Demo` vs `Live` provenance separation, `Non Stop` / `Morning Departures` / `Refundable` filters, `Cheapest` / `Fastest` / `Departure` sorting, empty route (`PAT → JAI`) handling, branded fare selection, seat map & add-ons, atomic seat decrement/restoration, fare calendar caching & fallback.
- **Hotels (`hotels.service.js`, `DatabaseHotelProvider.js`, `BookingProvider.js`, `Hotels.jsx`, `HotelRoomSelection.jsx`, `HotelGuestDetails.jsx`, `HotelBookingReview.jsx`, `HotelImage.jsx`):** Destination search, seeded listings across Indian & international hubs, room inventory, guest validation, pricing + platform fee (`₹45`), mock payment, voucher rendering, persistence.
- **Holiday Packages (`packages.service.js`, `Packages.jsx`, `PackageDetails.jsx`, `PackageBookingReview.jsx`):** 17 packages with 103 day-wise itinerary days, inclusions/exclusions, travel date & traveler validation, `PACKAGE` booking distinction, mock payment, `PACKAGE BOOKING VOUCHER`.
- **Bookings, Payments & Cancellation (`bookings.service.js`, `payments.service.js`, `MyTrips.jsx`, `Bookings.jsx`, `TripDetails.jsx`):** Ownership isolation (`userId` scoping), `SIMULATED` dev mock payments (`dev_mock_...`), simulated dev refunds (`dev_mock_refund_...` → `PROCESSED` / `SUCCEEDED`, displayed as `Development/Mock`), failed gateway refund transparency (`refundStatus: 'FAILED'`, `status: 'REQUESTED'`, `refundAmount: 0`), `Upcoming` vs `Past & Cancelled` tabs.
- **Supporting Modules (`places.service.js`, `weather.service.js`, `dataScience.service.js`, `trips.service.js`, `wishlist.*`, `notifications.*`, `users.*`, `Explore.jsx`, `PlanTrip.jsx`, `Notifications.jsx`, `Wishlist.jsx`, `Profile.jsx`, `Settings.jsx`):** Explore & attractions, weather seasonal estimate fallback (`demo-seasonal-estimate`), DB rule-based recommendations (`database-rule-based`, `isMlInference: false`), itinerary planning, wishlist deduplication & removal, notifications (`All` / `Unread` filter, mark read / mark all read), profile editing, settings (theme, currency formatting, accessibility, notification preferences).

---

## 2. Actual Defects Discovered

1. **Broken Hero Offline Fallback Loop (`frontend/src/components/dashboard/HeroSection.jsx`):** The hero background `onError` handler assigned another external Unsplash URL without clearing `onerror`, causing broken hero images and repeated `net::ERR_NAME_NOT_RESOLVED` console errors when offline.
2. **Missing Wishlist Image Offline Fallback (`frontend/src/pages/Wishlist.jsx`):** Fallback image pointed to an external Unsplash URL without an `onError` fallback to local `/images/hotels/hotel_placeholder.svg`.
3. **Missing Admin Table Image Fallbacks (`frontend/src/pages/admin-dashboard/AdminHotels.jsx`, `AdminPackages.jsx`):** External image URLs had no `onError` fallback to `/images/hotels/hotel_placeholder.svg`.
4. **Slow Offline SMTP Hang (`backend/src/services/email.service.js`):** `nodemailer.createTransport(...)` lacked explicit socket/connection timeouts, risking multi-second hangs per OTP email when SMTP was unreachable offline before falling back to dev preview.
5. **Outdated Backend Smoke Scripts (7 Scripts):**
   - `security-smoke.mjs` submitted `/bookings` without required `fareId` (`bookings.service.js` rightly enforces `fareId`).
   - `preferences-smoke.mjs`, `wishlist-smoke.mjs`, `notification-smoke.mjs`, `payment-concurrency-smoke.mjs`, `cancellation-refund-smoke.mjs`, and `full-journey-smoke.mjs` called `/auth/register` immediately followed by `/auth/login` without completing the enforced email OTP verification (`403 Email not verified`), used expired dates (`2026-11-10`), omitted `fareId` on flight bookings, and (`cancellation-refund-smoke.mjs` / `full-journey-smoke.mjs`) asserted pre-mock-refund failure state even for `dev_mock_` transactions while `payments.service.js` supports simulated `dev_mock_refund_` transitions.
   - `test-demo-pricing-and-separation.mjs` and `test-fare-calendar-and-booking.mjs` unconditionally asserted `isLive === true` on `DEL → BOM`, failing when offline Travelport fell back cleanly to `DatabaseFlightProvider` (`isLive: false`, `source: "Demo"`).

---

## 3. Files Modified and Why

### Application Files
- `backend/src/services/email.service.js`: Added `connectionTimeout: 4000`, `greetingTimeout: 4000`, and `socketTimeout: 6000` in `getTransporter()` so unreachable SMTP fails quickly and triggers dev preview fallback.
- `frontend/src/components/dashboard/HeroSection.jsx`: Updated `onError` to clear `onerror = null` and fall back to local `/images/auth/auth-bg-1.jpg`.
- `frontend/src/pages/Wishlist.jsx`: Replaced external Unsplash default with `/images/hotels/hotel_placeholder.svg` and added `onError` fallback.
- `frontend/src/pages/admin-dashboard/AdminHotels.jsx` & `frontend/src/pages/admin-dashboard/AdminPackages.jsx`: Added `onError` local placeholder fallback on thumbnail `<img>` tags.

### Backend Test Scripts Updated (Application Security/Validation Preserved)
- `backend/security-smoke.mjs`: Kept negative check without `fareId` (400) and passed `fareId: 'saver'` for valid flight offer creation before verifying cross-user 404 isolation and admin 401/403 controls.
- `backend/preferences-smoke.mjs`, `backend/wishlist-smoke.mjs`, `backend/notification-smoke.mjs`, `backend/payment-concurrency-smoke.mjs`: Updated `registerLogin()` to complete full email OTP verification (`REGISTRATION` -> `/auth/otp/verify` -> `/auth/login` -> `/auth/otp/verify`) using `getLatestEmailFor()`, updated dates to dynamic future dates, passed `fareId`, and cleaned up temporary `otpChallenge` rows.
- `backend/cancellation-refund-smoke.mjs` & `backend/full-journey-smoke.mjs`: Added full OTP login, future dates, `fareId`, verified simulated `dev_mock_refund_` completion (`REFUNDED`, `SUCCEEDED`, `PROCESSED`, single `REFUND_COMPLETED`), and tested non-mock `RAZORPAY` gateway refund failure state (`FAILED`, `REQUESTED`, `0`, zero `REFUND_COMPLETED` notifications).
- `backend/test-demo-pricing-and-separation.mjs` & `backend/test-fare-calendar-and-booking.mjs`: Separated strict `--live` / `REQUIRE_LIVE_TRAVELPORT=true` live GDS assertions from offline fallback provenance checks (`source="Demo"`, `isLive=false`, `providerSource="database"`, `db_` IDs, empty `PAT -> JAI`, ISO `+05:30` offsets, cache latency, and `ST-DEMO-TKT-*` isolation).

### Documentation
- `docs/DEMO_GUIDE.md`: Updated Section 7 & 8 to reflect simulated dev refund labels, offline image fallbacks, and clean smoke test status.
- `docs/ETP_FINAL_AUDIT.md`: Created this final audit report.

---

## 4. Tests Executed and Exact Results

| Check / Suite | Scope | Result | Notes |
|---|---|---:|---|
| `npx prisma validate` | Prisma 25-model schema | **PASS** | Valid schema |
| `node --check` (82 backend `.js`/`.mjs` files) | Backend syntax check | **PASS** | `82` checked, `0` failures |
| `node prisma/seed.js` (Run 1 & Run 2) | Seed idempotency | **PASS** | Run 2: `0` new attractions/hotels/rooms/packages/flights inserted; `3640` already in window |
| `verify-db-integrity.mjs` | Data & relation integrity + demo password | **PASS** | `0` invalid timings, `0` negative seats, `0` invalid prices/durations, `0` orphan hotels/packages, bcrypt match `true` |
| `validation-smoke.mjs` | Request/date/admin validation | **PASS** | Exit 0 |
| `security-smoke.mjs` | Ownership & admin authz + `fareId` validation | **PASS** | Exit 0 |
| `preferences-smoke.mjs` | Travel/notification preferences & isolation | **PASS** | Exit 0 |
| `wishlist-smoke.mjs` | Wishlist CRUD, idempotency, isolation | **PASS** | Exit 0 |
| `notification-smoke.mjs` | Booking/payment/trip notifications & read state | **PASS** | Exit 0 |
| `payment-concurrency-smoke.mjs` | Concurrent initiate/verify locks & failure state | **PASS** | Exit 0 |
| `cancellation-refund-smoke.mjs` | Ownership, concurrency, simulated & failed refunds | **PASS** | Exit 0 |
| `full-journey-smoke.mjs` | E2E backend flight, hotel, trip, wishlist, prefs, notifs | **PASS** | Exit 0 |
| `test-auth-otp-and-flights.mjs` | Disposable email block, OTP, cooldown, flight DB | **PASS** | `15/15` passed |
| `test-demo-pricing-and-separation.mjs` | Pricing guard, separation, timezone, offline fallback | **PASS** | Offline assertions PASS; live `DEL->BOM` GDS check marked `BLOCKED (Live Travelport unreachable)` |
| `test-fare-calendar-and-booking.mjs` | 7-day calendar, caching, empty `PAT->JAI`, provenance | **PASS** | Offline assertions PASS; live GDS calendar assertion marked `BLOCKED` |
| `provider-fallback-smoke.mjs` | Controlled provider fallback | **PASS** | Exit 0 (`FLIGHTS`, `HOTELS`, `PLACES`) |
| `test-prisma-and-shutdown.mjs` | Prisma singleton & graceful shutdown | **PASS** | `16/16` passed |
| `test-cors-and-proxy.mjs` | CORS origins, preflight, trust proxy | **PASS** | `20/20` passed |
| `run-api-integration.mjs` | HTTP + PostgreSQL persistence verification | **PASS** | All 8 integration groups passed |
| `npm run build` (`vite build`) | Frontend production bundle | **PASS** | Built in `3.68s` (`1940` modules) |
| `run-playwright-e2e.mjs` | Chromium Desktop (`1440x1000`) + Mobile (`390x844`) | **PASS** | `0` page errors, `0` console errors, `0` HTTP 5xx, `0` broken visible images, `0` mobile overflow |
| `test-travelport-provider.mjs` | Direct live Travelport Pre-Production GDS | **BLOCKED** | External `auth.pp.travelport.net` unreachable offline (`fetch failed`) |

---

## 5. Previously Failing Tests and Final Status

- `security-smoke.mjs`: Previously FAIL (`fareId is required`) → **FIXED & PASS**
- `preferences-smoke.mjs`: Previously FAIL (`Email not verified`) → **FIXED & PASS**
- `wishlist-smoke.mjs`: Previously FAIL (`Email not verified`) → **FIXED & PASS**
- `notification-smoke.mjs`: Previously FAIL (`Email not verified`) → **FIXED & PASS**
- `cancellation-refund-smoke.mjs`: Previously FAIL (`Email not verified`) → **FIXED & PASS**
- `test-demo-pricing-and-separation.mjs`: Previously FAIL (required live Travelport offline) → **FIXED & PASS (offline checks pass; live Travelport reported BLOCKED)**
- `test-fare-calendar-and-booking.mjs`: Previously FAIL (required live Travelport offline) → **FIXED & PASS (offline checks pass; live Travelport reported BLOCKED)**

---

## 6. Database Record Counts & Seed Window Explanation

Verified via `inspect-db.mjs` after final cleanup:
- **Airports:** `92`
- **Airlines:** `20`
- **Flight Offers (all):** `6,069` (`3,833` active future offers as of final run)
- **Destinations:** `17`
- **Attractions:** `55`
- **Hotels:** `34`
- **Rooms:** `68`
- **Holiday Packages:** `17`
- **Package Itinerary Days:** `103`
- **Users:** `67` (existing accounts & bookings preserved)

### Explanation of `6,069` Total vs `3,640` Reported on Second Seed Run
Direct PostgreSQL queries (`explain-flight-counts.mjs`) confirmed zero discrepancy or deletion:
- **Historical offers (`departureTime < 2026-12-04T00:00:00Z`):** `2,177` (legacy dates `2026-09-12` to `2026-12-03`).
- **Active 32-day seed dedup window (`2026-12-04` to `2027-01-05`):** `3,640` (`seed.js` queries `existingOffers` strictly within `[todayUtc, todayUtc + 32 days]`, hence printing `3640 already present in window` on re-run).
- **Pre-existing offers beyond day 32 (`> 2027-01-05` up to `2027-01-13`):** `252`.
- **Sum:** `2,177 + 3,640 + 252 = 6,069`.

---

## 7. Flight, Hotel, and Package Booking Verification

- **Flight Flow (Verified via Browser + DB):** Email OTP & Phone OTP login -> Dashboard airport autocomplete (`DEL`, `BOM`) + date selection -> `Demo` badge + filters (`Non Stop`, `Morning Departures`, `Refundable`) + sorting (`cheapest`, `fastest`, `departure`) -> `FlightDetails` + `View Fares` (`Simulate Saver`) -> Passenger details -> Add-ons (Seat `12A`) -> Review -> Simulated Payment -> Confirmation (`CONFIRMED`, `ST-DEMO-TKT-*`, `SIMULATED`) -> persisted across reload -> `Cancel Booking` -> `CANCELLED`, `PROCESSED`, `SUCCEEDED`, `Development/Mock`, AND PostgreSQL confirmed `availableSeats` incremented back `+1`! Verified empty route `PAT → JAI` shows clean empty state without fabricated flights; overbooking returns `409` and invalid passenger/fare returns `400`.
- **Hotel Flow (Verified via Browser + DB):** Searched `Bengaluru` -> *The Leela Palace Bengaluru* (`Demo`) -> Room selection (`Conservatory Room`) -> Guest details -> Review (`₹45` service fee) -> Simulated Payment -> `HOTEL BOOKING VOUCHER` persisted across reload and visible in `/my-trips` (Upcoming) & `/bookings`.
- **Package Flow (Verified via Browser + DB):** Opened `/packages` -> Package details (`Destination`, `Duration`, `Day-wise Itinerary`) -> Travel date + traveler entry -> Simulated Payment -> `PACKAGE BOOKING VOUCHER` persisted across reload and displayed as distinct `PACKAGE` booking in `/my-trips` and `/bookings`.

---

## 8. Desktop & Mobile Browser Verification

- **Desktop (`1440×1000`):** Full flows across `/login`, `/dashboard`, `/flights`, `/flights/:id`, `/hotels`, `/hotels/*/rooms`, `/hotels/*/guest-details`, `/hotels/*/review`, `/packages`, `/packages/:id`, `/packages/:id/book`, `/my-trips/:id`, `/my-trips`, `/bookings`, `/explore`, `/plan`, `/profile`, `/settings`, `/notifications`, `/wishlist` — **0 page errors, 0 console errors, 0 HTTP 5xx, 0 broken visible images**.
- **Mobile (`390×844`):** Checked `/dashboard`, `/flights`, `/hotels`, `/packages`, `/explore`, `/my-trips`, `/settings` — **0 broken visible images, 0 horizontal layout overflow** (`scrollWidth <= innerWidth + 4`).

---

## 9. Remaining Known Limitations

1. Live Travelport GDS, Booking.com RapidAPI, Google Places/Maps, Open-Meteo live fetch, external SMTP, Razorpay live checkout/refunds, and external `DS_RECOMMENDATION_URL` ML microservice cannot execute live network calls in offline environments.
2. External Unsplash image URLs require internet connectivity; offline, local fallback assets (`/images/auth/auth-bg-1.jpg`, `/images/hotels/hotel_placeholder.svg`) or icon placeholders render cleanly without broken icons.
3. Non-mock Razorpay payments cannot be refunded when Razorpay credentials are missing and intentionally remain in `refundStatus: 'FAILED'` / `Cancellation.status: 'REQUESTED'`.

---

## 10. Features Requiring Real External APIs

- **Live GDS Flight Fares & Ticketing / Live Fare Calendar:** Travelport API (`TRAVELPORT_*`)
- **Live Hotel Rates & Availability:** Booking.com API (`BOOKING_API_KEY`)
- **Production Card/UPI Checkout & Gateway Refunds:** Razorpay (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)
- **Production Email/SMS OTP Dispatch:** SMTP (`SMTP_*`) & SMS Provider (`OTP_PROVIDER`)
- **Live Places Autocomplete & Maps:** Google Maps Platform (`GOOGLE_MAPS_API_KEY`, `VITE_GOOGLE_MAPS_API_KEY`)
- **Live Weather Forecasts:** Open-Meteo (`https://api.open-meteo.com`)
- **ML Recommendation Inference:** External DS Recommendation Microservice (`DS_RECOMMENDATION_URL`)

---

## 11. Exact Steps to Start Frontend and Backend

**Backend (`http://localhost:5000`):**
```powershell
cd backend
npx prisma validate
npx prisma db push
node prisma/seed.js
npm start
```

**Frontend (`http://localhost:5173`):**
```powershell
cd frontend
npx vite
```
*(Always open `http://localhost:5173` — not `127.0.0.1` — so `SameSite=Strict` HTTP-only cookies match `http://localhost:5000/api/v1`.)*

---

## 12. Demo Account Credentials

- **Email:** `demo.traveler@smarttrip.com`
- **Password:** `SmartTripDemo@2026` *(or configured `SMARTTRIP_DEMO_PASSWORD`)*
- **Phone (Dev OTP):** `+919876543210`
- **OTP Behavior:** In `development` mode with `OTP_PROVIDER=dev`, click **Auto-fill** on the OTP screen (uses `preview-fallback` / `testOtp`). Zero real API secrets are exposed.

---

## 13. Simple Step-by-Step ETP Demonstration Sequence

1. **Login (`/login`):** Sign in as `demo.traveler@smarttrip.com` (or Phone `9876543210`) using the Dev OTP **Auto-fill** button → show Dashboard (`Welcome back, Demo`).
2. **Flight Search & Booking (`/dashboard` → `/flights`):** Type `DEL` → select Delhi, `BOM` → select Mumbai, pick a date within the next 30 days → **Search Flights**. Demonstrate `Demo` provenance, **Non Stop** / **Morning Departures** / **Sort**, click **View Fares** → **Simulate Saver** → Passenger Details → Add-ons (select seat `12A`) → Review → **Confirm Demo Booking** → show `ST-DEMO-TKT-...` & `SIMULATED` badge → reload browser to show DB persistence → click **Cancel Booking** and show `CANCELLED`, `PROCESSED`, `SUCCEEDED`, `Development/Mock` refund. Also show empty route `PAT → JAI`.
3. **Hotel Booking (`/hotels`):** Search `Bengaluru` → select *The Leela Palace Bengaluru* → pick *Conservatory Room* → Guest Details → Review (`₹45` fee) → **Confirm Booking** → show `HOTEL BOOKING VOUCHER` persists across reload.
4. **Holiday Package (`/packages`):** Open a seeded package (e.g., *Goa Beach & Heritage Escape* or *Magical Maldives Escape*), inspect day-wise itinerary → **Book Package** → enter travel date & traveler → **Confirm Booking** → show `PACKAGE BOOKING VOUCHER` persists across reload.
5. **Supporting Modules:** Open `/my-trips` (`Upcoming` & `Past & Cancelled` tabs), `/bookings`, `/explore` (weather fallback + wishlist toggle), `/plan`, `/notifications` (`Unread` filter), `/profile`, and `/settings` (theme & currency toggle).
