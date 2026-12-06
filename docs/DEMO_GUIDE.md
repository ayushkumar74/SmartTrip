# SmartTrip — Academic Project Demo Guide

This guide explains how to run and demonstrate the SmartTrip travel booking platform using the PostgreSQL + Prisma database-backed demo environment when external travel, email, SMS, or ML APIs are unavailable.

---

## 1. Prerequisites & How to Run the Application

### Prerequisites
- PostgreSQL running and reachable via `DATABASE_URL` in `backend/.env`
- Node.js (v20+ recommended) and npm

### Setup & Seeding (Idempotent)
1. Validate schema & sync database tables (non-destructive):
   ```powershell
   cd backend
   npx prisma validate
   npx prisma db push
   ```
2. Run the idempotent demo seed script (safe to run multiple times; preserves existing users and bookings):
   ```powershell
   node prisma/seed.js
   ```
   *(Or via npm: `npm run seed` / `npx prisma db seed`.)*

### Starting Backend & Frontend
Terminal 1 — Backend API (`http://localhost:5000`):
```powershell
cd backend
npm start
```
*(Or `npm run dev` on Windows.)*

Terminal 2 — Frontend App (`http://localhost:5173` / Vite dev server):
```powershell
cd frontend
npx vite
```
*(Or `npm run dev` on Windows.)*

> **Important (Local Cookie Origin):** Always open the app using `http://localhost:5173` (matching `VITE_API_URL=http://localhost:5000/api/v1`), not `127.0.0.1`, so `SameSite=Strict` HTTP-only auth cookies are sent with API requests.

---

## 2. Demo Account Login Instructions

A verified traveler account is seeded automatically if missing:
- **Email:** `demo.traveler@smarttrip.com`
- **Password:** `SmartTripDemo@2026` (or the value of `SMARTTRIP_DEMO_PASSWORD` if configured)
- **Phone:** `+919876543210`
- **Username:** `demo_traveler`
- **Sample Trip:** 1 pre-seeded trip (`4-Day Delhi & Jaipur Royal Escape`)

### Recommended Demo Login Flows
1. **Email + Password + Dev OTP (`UnifiedAuth`):**
   - Go to `/login` and choose **Email**.
   - Enter `demo.traveler@smarttrip.com` and click **Continue**.
   - Alternatively, enter `demo.traveler@smarttrip.com` with OTP when prompted; in `development` mode with `OTP_PROVIDER=dev`, if external SMTP is unreachable, `email.service.js` falls back cleanly to a local preview and the UI displays a dev OTP **Auto-fill** button alongside the 6-digit code.
2. **Phone + Dev OTP:**
   - Choose **Phone**, enter `+919876543210`, click **Continue**, and use the displayed dev OTP / **Auto-fill** control.

---

## 3. Sample Flight Search Routes

97 daily flight templates are seeded across a rolling **30-day** window from today (70 directed airport pairs across 22 major hubs). Searching dates within the next 30 days guarantees available inventory.

### Domestic Routes (India)
- `DEL → BOM` (Delhi → Mumbai): Multiple carriers (`AI`, `6E`, `UK`, `QP`), Economy / Premium Economy / Business, direct & multi-price options
- `BOM → DEL` (Mumbai → Delhi)
- `DEL → BLR` (Delhi → Bengaluru): Includes direct flights (`6E-2131`, `AI-506`) and a 1-stop connecting option (`SG-8715`) for testing stops filters
- `DEL → HYD`, `DEL → MAA`, `DEL → CCU`, `DEL → GOI`, `DEL → JAI`, `DEL → AMD`, `DEL → LKO`, `DEL → COK`, `DEL → SXR`, `DEL → GAU`, `DEL → PNQ`, `DEL → PAT`
- Cross-city routes: `BOM ↔ BLR`, `BOM → GOI`, `BOM → HYD`, `BOM → MAA`, `BOM → CCU`, `BOM → COK`, `BLR → GOI`, `BLR → HYD`, `BLR → MAA`, `BLR → COK`, `BLR ↔ PNQ`, `CCU ↔ GAU`, `PAT → BOM`, `PAT → IXC`

### International Routes
- **Dubai (`DXB`):** `DEL ↔ DXB`, `BOM ↔ DXB`, `HYD → DXB`, `BLR → DXB`, `COK → DXB`
- **Singapore (`SIN`):** `DEL ↔ SIN`, `BOM → SIN`, `BLR → SIN`, `MAA → SIN`
- **Bangkok (`BKK`):** `DEL ↔ BKK`, `BOM → BKK`
- **London (`LHR`):** `DEL ↔ LHR`, `BOM → LHR`, `BLR → LHR`
- **Paris (`CDG`):** `DEL ↔ CDG`, `BOM → CDG`

### Empty-State Demonstration Route
- `PAT → JAI` (Patna → Jaipur): Intentionally has **0 seeded flights** so you can demonstrate the empty search state (`No flights found`) cleanly.

---

## 4. Sample Hotel Destinations

34 properties (each with 2 room types = 68 room records) are seeded across Indian and international destinations:

- **Bengaluru:** *The Leela Palace Bengaluru*, *Lemon Tree Premier Ulsoor Lake*
- **New Delhi:** *The Taj Mahal Hotel New Delhi*, *The Imperial New Delhi*, *The Leela Palace New Delhi*
- **Mumbai:** *Taj Mahal Tower Mumbai*, *Trident Nariman Point*
- **Goa:** *The Leela Goa*, *W Goa*
- **Jaipur:** *Rambagh Palace*, *Fairmont Jaipur*
- **Hyderabad:** *Taj Falaknuma Palace*, *Novotel Hyderabad Convention Centre*
- **Chennai:** *ITC Grand Chola*, *Taj Coromandel Chennai*
- **Kolkata:** *The Oberoi Grand Kolkata*, *ITC Royal Bengal*
- **Other Indian Destinations:** Udaipur (*Taj Lake Palace*), Agra (*The Oberoi Amarvilas*), Pune (*Conrad Pune*), Ahmedabad (*Hyatt Regency Ahmedabad*), Lucknow (*Taj Mahal Lucknow*), Kochi (*Grand Hyatt Kochi Bolgatty*), Srinagar (*The Lalit Grand Palace Srinagar*), Gulmarg (*The Khyber Himalayan Resort*), Kumarakom (*Kumarakom Lake Resort*), Patna (*Hotel Maurya Patna*), Guwahati (*Radisson Blu Hotel Guwahati*)
- **International Destinations:** Dubai (*Atlantis The Palm Dubai*, *JW Marriott Marquis Hotel Dubai*), Singapore (*Marina Bay Sands Singapore*), Bangkok (*Mandarin Oriental Bangkok*), London (*The Savoy London*), Paris (*Hotel Plaza Athenee Paris*)

---

## 5. Available Holiday Packages (17 Seeded Packages)

Every package includes full highlights, inclusions, exclusions, ratings, and a complete day-wise itinerary (103 itinerary days total):

| Package Name | Destination | Duration | Base Price (INR) |
|---|---|---:|---:|
| Goa Beach & Heritage Escape | Goa, India | 4 Days | ₹28,500 |
| Manali & Solang Valley Adventure | Manali, India | 5 Days | ₹24,500 |
| Varanasi & Spiritual Heartland | Varanasi, India | 4 Days | ₹26,000 |
| Kashmir Paradise & Gulmarg Snow Tour | Kashmir, India | 6 Days | ₹44,000 |
| Andaman Coral Islands Retreat | Andaman, India | 6 Days | ₹48,000 |
| Kerala Backwater Serenity | Kerala, India | 6 Days | ₹52,000 |
| Leh Ladakh Himalayan Expedition | Ladakh, India | 7 Days | ₹54,000 |
| Royal Rajasthan Heritage Circuit | Jaipur-Udaipur, India | 8 Days | ₹64,000 |
| Golden Triangle Tour | Delhi-Agra-Jaipur, India | 7 Days | ₹68,000 |
| Bangkok & Phuket Thailand Discovery | Bangkok, Thailand | 6 Days | ₹62,000 |
| Singapore City & Sentosa Fun | Singapore | 5 Days | ₹74,000 |
| Bali Romantic Getaway | Bali, Indonesia | 7 Days | ₹79,000 |
| Dubai Luxury Experience | Dubai, UAE | 5 Days | ₹89,000 |
| Magical Maldives Escape | Maldives | 6 Days | ₹1,18,000 |
| Paris & French Riviera Romance | Paris, France | 6 Days | ₹1,38,000 |
| Classic London & Edinburgh Explorer | London, UK | 7 Days | ₹1,45,000 |
| Swiss Alps Winter Wonderland | Switzerland | 8 Days | ₹1,75,000 |

---

## 6. Complete Booking Demonstration Sequence

1. **Authenticate:** Sign in at `/login` as `demo.traveler@smarttrip.com` (`Dashboard` loads user profile and Upcoming Trips).
2. **Flight Flow:**
   - Search `DEL` → `BOM` (or `DEL` → `BLR`) for a date 3–7 days ahead (`1` Adult, `Economy`).
   - Show the **Demo Flight / Demo Sandbox Inventory** provenance badge on cards.
   - Toggle **Non Stop**, **Morning Departures**, and **Sort By** (`Cheapest` / `Fastest`).
   - Click **View Fares**, choose a simulated fare (`Simulate Saver` / `Flexi` / `Business`).
   - Fill passenger details → select a seat (e.g., `12A`) and add-ons on `/addons` → check confirmation summary on `/review`.
   - Accept terms and click **Confirm Demo Booking** → dev payment completes → redirects to `/my-trips/:id` showing `SmartTrip Flight Booking Confirmation`, `CONFIRMED` status, `ST-DEMO-TKT-...` ticket ID, and `SIMULATED` payment status.
   - Refresh the browser page to prove PostgreSQL persistence.
3. **Hotel Flow:**
   - Navigate to `/hotels`, search `Bengaluru` (e.g., `check-in` 6 days ahead, `check-out` 8 days ahead).
   - Observe **Demo** provenance badge → click **View Rooms / Select Room** on *The Leela Palace Bengaluru*.
   - Select a room (`Conservatory Room`) → complete guest details → review nightly subtotal + platform fee (`₹45`) → check terms and click **Confirm Booking**.
   - Verify `/my-trips/:id` renders `HOTEL BOOKING VOUCHER`, `CONFIRMED` status, and persists on reload.
4. **Package Flow:**
   - Open `/packages`, click **View Details** on *Goa Beach & Heritage Escape* to show day-wise itinerary, inclusions, and exclusions.
   - Click **Book Package**, select travel date and traveler details, accept terms, and **Confirm Booking** → verify `PACKAGE BOOKING VOUCHER` persists on reload.
5. **Supporting Pages:**
   - Visit `/explore` (17 seeded destinations + weather card + recommendations), `/plan` (AI trip planner backed by DB data & OpenStreetMap fallback when Google Places is offline), `/my-trips` (shows Flight, Hotel, and Package bookings + cancel action restoring flight seats), `/notifications`, `/wishlist`, `/profile`, and `/settings`.

---

## 7. Expected Data Source Labels

| Module | Offline / Demo Label | Live Provider Label (when external API succeeds) |
|---|---|---|
| Flights Search & Fare Calendar | `Demo` (`isLive: false`, `providerSource: 'database'`, ticket prefix `ST-DEMO-TKT-...`) | `Live` (`isLive: true`, `providerSource: 'travelport'`) |
| Hotels Search & Details | `DEMO` / `Demo Booking` (`provider: 'DATABASE'`, booking prefix `DB-HTL-...`) | `LIVE` (`booking-api`) |
| Packages | Database catalog (`bookingType: 'PACKAGE'`) | N/A |
| Payments & Refunds | `SIMULATED` (`mode: 'MOCK'`, `transactionId: 'dev_mock_...'`); cancelling simulated bookings creates `dev_mock_refund_...` (`PROCESSED` / `SUCCEEDED`, displayed as `Development/Mock`) | `COMPLETED` (`RAZORPAY`) and real gateway refunds |
| Weather | `demo-seasonal-estimate` (`isLive: false, isDemo: true`) | `open-meteo` (`isLive: true, isDemo: false`) |
| Recommendations | `database-rule-based` (`isMlInference: false`) | External DS ML service (`DS_RECOMMENDATION_URL`) |
| OTP Email / SMS | `preview-fallback` (`isDemo: true`, shown in dev preview UI; fast 4s SMTP connect timeout) | Real SMTP (`nodemailer`) |

---

## 8. Known Limitations

- **Live External APIs Unavailable Offline:** Travelport Pre-Production GDS (`TRAVELPORT_*`), Google Places/Maps (`GOOGLE_MAPS_API_KEY`), Open-Meteo live weather fetch, external SMTP (`SMTP_*`), Razorpay gateway (`RAZORPAY_*`), Booking.com API (`BOOKING_API_KEY`), and Data Science ML recommendation service (`DS_RECOMMENDATION_URL`) fall back to local database/demo providers or return safe offline errors (`test-travelport-provider.mjs` is blocked offline when Travelport is unreachable).
- **External Unsplash Images Offline:** Destination and package seed records reference Unsplash image URLs for online richness; in strictly offline environments, frontend image components fall back cleanly to local assets (`/images/auth/auth-bg-1.jpg` on Dashboard Hero, `/images/hotels/hotel_placeholder.svg` across hotels, packages, explore, wishlist, and vouchers, and placeholder icon cards on inspiration strips).
- **Non-Mock Gateway Refunds Without Razorpay Credentials:** Real (non-`dev_mock_`) Razorpay payments cannot be refunded when Razorpay keys are unconfigured and safely remain in `refundStatus: 'FAILED'` / `Cancellation.status: 'REQUESTED'`.
