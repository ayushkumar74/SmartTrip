# SmartTrip Technical Reference & System Architecture
**Academic Research Paper Documentation Package**  
*Document Version: 1.0.0 | Date: October 2026 | System Status: Active Development / Capstone Architecture*

---

## 1. Project Overview


### 1.1 Problem Statement
Modern digital travel platforms frequently suffer from fragmentation, opaque pricing, and disjointed user journeys. Users are typically forced to switch between multiple specialized portals for flight comparison, hotel reservations, curated holiday packages, and day-by-day itinerary planning. Furthermore, multi-provider travel systems face severe engineering challenges regarding data consistency, inventory synchronization, currency conversions, transaction atomicity across third-party GDS (Global Distribution Systems), and privacy preservation when feeding behavioral data to external machine learning (Data Science) pipelines.

### 1.2 Project Objectives
SmartTrip was engineered as an intelligent, unified travel booking and itinerary planning ecosystem. The primary objectives are:
1. **Unified Multi-Modal Marketplace**: Provide an integrated booking experience for flights, hotels, holiday packages, and custom itineraries within a single cohesive interface.
2. **Provider Resilience & Graceful Fallback**: Implement a robust provider abstraction layer capable of querying live industry aggregators (Travelport GDS, Duffel, Booking.com) while seamlessly failing over to a persistent, curated database catalog when external providers are unconfigured, rate-limited, or offline.
3. **Transparent Live vs. Demo Separation**: Clearly distinguish live GDS offers from catalog demo offers so users and researchers understand the origin, pricing tier, and live-booking validity of each inventory item.
4. **Strict Transactional Security & Data Consistency**: Ensure all multi-item bookings, passenger assignments, payment status transitions, and cancellations/refunds adhere to ACID transaction semantics using PostgreSQL and Prisma ORM.
5. **Privacy-Preserving Data Science Boundary**: Maintain an isolated backend proxy for intelligent recommendations, dynamic pricing intelligence, and automated itinerary generation without ever exposing user credentials, payment details, or PII to external ML services.

### 1.3 Proposed Solution
SmartTrip implements a layered, service-oriented architecture:
- **Client Tier**: A responsive Single Page Application (SPA) built with React 19 and Vite 8, featuring an animated travel modal, MakeMyTrip-inspired phone-first OTP authentication, live flight filter panels, interactive seat-selection grids, and an administrative control panel.
- **Application Tier**: A modular Node.js / Express 5 REST API enforcing JWT session management via secure HTTP-only cookies, structured Zod request validation, rate limiting, and defensive provider fallback routines.
- **Data & Persistence Tier**: PostgreSQL managed through Prisma ORM with strict relational constraints, composite indexes, and custom schema extensions for master datasets (airports, airlines, destinations, attractions, hotels, rooms, and holiday packages).
- **Service Integration Tier**: Adapter services for live flight search (Travelport GDS, Duffel), hotel search (Booking.com API), geolocation and routing (Google Places/Routes APIs), weather forecasting (Open-Meteo), email delivery (Nodemailer/SMTP), payment processing (Razorpay API with HMAC verification), and external AI/DS microservices.

### 1.4 Target Users
- **End Consumers / Travelers**: Search, compare, and book domestic and international flights, reserve hotel rooms with custom meal plans, buy curated vacation packages, and build multi-day itineraries.
- **Trip Planners**: Users creating structured day-by-day travel schedules linking destination attractions, hotel stays, and custom notes.
- **Platform Administrators**: Superusers monitoring platform transactions, reviewing real-time flight and hotel catalog states, tracking bookings, and auditing user accounts.

### 1.5 Main Modules & Current Implementation Status
| Module | Core Responsibility | Current Implementation Status |
| :--- | :--- | :--- |
| **Authentication & Profile** | Phone/Email OTP, Google OAuth2, JWT cookie sessions, Profile Completion | **Fully Implemented** (Email OTP live via Gmail SMTP; Phone OTP in dev demo mode without carrier SMS; Google OAuth followed by email OTP) |
| **Flights & GDS Engine** | Live flight search, fare calendar, seat mapping, add-on baggage/meals | **Fully Implemented** (Multi-provider: Travelport pre-production active; Duffel implemented but dormant; Database fallback on classified failure) |
| **Hotels & Accommodations** | City hotel search, room types, guest preferences, meal plan options | **Fully Implemented** (Booking.com API integration + Local Database catalog fallback) |
| **Holiday Packages** | Pre-packaged multi-day vacation packages with day-by-day itineraries | **Fully Implemented** (Curated database catalog with day itineraries) |
| **Itinerary & Trip Planner** | Day-by-day trip builder linking attractions, accommodations, and activities | **Fully Implemented** (Relational `Trip` -> `TripDay` -> `TripActivity` CRUD) |
| **Booking & Reservation** | Cross-product booking records, passenger records, PNR/e-ticket generation | **Fully Implemented** (ACID transactions with unique booking references) |
| **Payments & Transactions** | Order initiation, gateway verification, webhook processing, dev bypass | **Fully Implemented** (Razorpay SDK integrated; Dev mock bypass active; No live bank-card processing) |
| **Cancellations & Refunds** | Booking status lifecycle, automated refund creation, email alerts | **Fully Implemented** (Handled inside `bookings.service.js` with Prisma transactions) |
| **Places & Geolocation** | Destination autocompletion, place details, drive route computation | **Fully Implemented** (Google Places (New) & Routes APIs + Database fallback) |
| **Weather Forecast** | Real-time weather and 7-day forecast for destinations | **Fully Implemented** (Open-Meteo API live integration, zero-cost) |
| **Notifications** | In-app alerts for bookings, payments, and system notices | **Fully Implemented** (Prisma-backed notification inbox) |
| **Wishlist** | Bookmarking destinations, hotels, and holiday packages | **Fully Implemented** (Composite unique constraints per user) |
| **Admin Dashboard** | Oversight of revenue, bookings, user roles, catalog inventory | **Fully Implemented** (Role-protected `/admin/*` views) |
| **Data Science Integration** | Recommendations, price prediction, AI itinerary generation, analytics | **Proxy Implemented / Downstream Offline** (Authenticated reverse proxy with timeouts; downstream ML inference services unconfigured/offline) |

---

## 2. Technology Stack

### 2.1 Concrete Repository Technologies

```text
+---------------------------------------------------------------------------------------------------------+
|                                             SMARTTRIP STACK                                             |
+---------------------------------------------------------------------------------------------------------+
| Layer               | Technology                        | Version / Implementation Reality              |
+---------------------+-----------------------------------+-----------------------------------------------+
| Frontend Framework  | React                             | ^19.2.8                                       |
| Client Build Tool   | Vite                              | ^8.2.2                                        |
| Routing             | React Router DOM                  | ^7.18.2                                       |
| Styling & Design    | Tailwind CSS                      | ^4.3.3                                        |
| UI Icons            | Lucide React                      | ^1.34.0                                       |
| HTTP Client         | Axios                             | ^1.20.0 (withCredentials: true)               |
| OAuth Provider      | @react-oauth/google               | ^0.13.5 (GIS popup flow)                      |
| Server Runtime      | Node.js (ECMAScript Modules)      | v20+ / v24+ compatible                        |
| Backend Framework   | Express                           | ^5.2.1                                        |
| Database            | PostgreSQL                        | v15+ / v18+                                   |
| ORM / Query Builder | Prisma ORM                        | ^6.19.3 (25 relational models)                |
| Session Management  | JSON Web Tokens (jsonwebtoken)    | ^9.0.3 (Secure HTTP-only cookies)             |
| Cookie Parser       | cookie-parser                     | ^1.4.7                                        |
| Password Hashing    | bcryptjs                          | ^3.0.3 (10 salt rounds)                       |
| Security & Guard    | Helmet                            | ^8.3.0                                        |
| Rate Limiting       | express-rate-limit                | ^8.6.2                                        |
| Schema Validation   | Zod                               | ^4.4.3                                        |
| Google Auth Lib     | google-auth-library               | ^11.0.2 (Server-side ID token verification)   |
| Payment Gateway SDK | Razorpay                          | ^2.9.8 (SDK integrated; Dev mock bypass used) |
| Email Transport     | Nodemailer                        | ^10.1.7 (Live Gmail SMTP: smtp.gmail.com:465) |
| Flight GDS Client   | Custom XML/JSON Travelport Client | Active Pre-production Trial Integration       |
| Flight Alternate    | @duffel/api                       | ^4.29.0 (Implemented; Dormant without API key)|
| Live Weather        | Open-Meteo REST API               | Live zero-cost weather integration            |
| Linter              | Oxlint                            | ^1.79.0                                       |
| Browser Testing     | Playwright                        | ^1.63.0                                       |
+---------------------------------------------------------------------------------------------------------+
```

---

## 3. System Architecture

### 3.1 Architectural Pattern
SmartTrip follows a modern **Controller-Service-Provider-Repository** architecture with unidirectional data flow and strict separation of concerns.

1. **Client Tier (Frontend)**:
   - Built on React 19 using function components, hooks, and contextual providers (`AuthContext`, `SettingsProvider`).
   - Centralized Axios instance (`frontend/src/services/api.js`) automatically sets `withCredentials: true`, enabling seamless cookie-based authentication across all API calls.
   - Design system leverages modern micro-animations, electric conic-gradient borders, and a synchronized travel image carousel.

2. **API Gateway & Routing Tier (Backend Express 5)**:
   - Configured in `backend/src/app.js` and `backend/src/server.js`.
   - Security pipeline: `helmet()` for headers, dynamic CORS verification against allowed origins, request timing logger, and rate limiters (`express-rate-limit`).
   - Unified API response wrapper (`apiResponse.js`):
     ```json
     { "success": true, "message": "...", "data": { ... } }
     ```

3. **Service & Provider Tier**:
   - Business logic is encapsulated in discrete services (`flights.service.js`, `bookings.service.js`, `payments.service.js`, `places.service.js`).
   - External flight providers use an abstract base class (`FlightProvider.js`) with dynamic factory initialization. Travelport pre-production XML/JSON GDS is the primary active external flight provider. Duffel is fully coded (`DuffelProvider.js`) but dormant in this environment due to unconfigured credentials.
   - If live GDS calls encounter network timeouts, invalid credentials, or parsing exceptions, the classifier utility (`shouldFallbackToDatabase.js`) automatically diverts execution to `DatabaseFlightProvider`, retrieving deterministic inventory from PostgreSQL without failing the user request.
   - All flight offers returned to the frontend are stamped with explicit provenance metadata: `source: 'Live' | 'Demo'`, `providerSource: 'travelport' | 'duffel' | 'database'`, and `isLive: boolean`.

4. **Persistence Tier (Prisma + PostgreSQL)**:
   - Prisma Client acts as the database abstraction layer over 25 relational models.
   - Financial and inventory transactions are executed via `prisma.$transaction()` to guarantee that reservations, seat locks, passenger records, and payment states update atomically.

5. **External Data Science Proxy Layer**:
   - The backend exposes `/api/v1/data-science/*` as an authenticated reverse proxy (`dataScienceClient.js`).
   - Handles client requests for `/recommend`, `/price-intelligence`, `/trip-plan`, and `/analytics`.
   - Derives `userId` securely from the JWT cookie, injects request timeout abort controllers (`AbortController`), attaches internal authorization headers (`x-ds-service-key`), and returns structured JSON responses.
   - **Academic Distinction**: The proxy client architecture is fully implemented, but external downstream ML inference microservices (e.g. Python FastAPI models) are currently unconfigured/offline in this environment. Calls to proxy endpoints gracefully yield HTTP 503 Service Unavailable by design.

### 3.2 Mermaid Architecture Diagram

```mermaid
flowchart TB
    subgraph ClientTier ["Frontend Client (React 19 + Vite 8)"]
        UI["SmartTrip UI / Tailwind CSS"]
        AuthModal["Unified Auth Modal\n(Phone Demo OTP / Google / Email)"]
        FlightSearch["Flight Search & Fare Calendar"]
        FlightBookingFlow["Flight Details -> Passenger -> Addons -> Review"]
        HotelSearch["Hotel & Room Booking"]
        TripPlanner["Interactive Itinerary Planner"]
        AdminUI["Admin Dashboard (/admin/*)"]
    end

    subgraph MiddlewareTier ["Express 5 Middleware & Security"]
        Cors["CORS (Dynamic Origin Check)"]
        Helmet["Helmet HTTP Headers"]
        RateLimit["Rate Limiter (Auth & OTP limits)"]
        CookieAuth["Auth Middleware (JWT Cookie Parser)"]
    end

    subgraph ServiceTier ["Backend Services & Providers"]
        AuthSvc["Auth Service\n(auth.service.js / auth.otp.js)"]
        FlightSvc["Flight Service (Provider Factory)\n(flights.service.js)"]
        HotelSvc["Hotel Service\n(hotels.service.js)"]
        BookingSvc["Booking Service (ACID Engine)\n(bookings.service.js)"]
        PaymentSvc["Payment Service\n(payments.service.js)"]
        PlacesSvc["Places & Route Service\n(places.service.js)"]
        WeatherSvc["Weather Service\n(weather.service.js)"]
        DSSvc["Data Science Proxy Client\n(dataScienceClient.js)"]
    end

    subgraph ExternalProviders ["External Gateways & Integrations"]
        TravelportGDS["Travelport GDS\n(Active Pre-production Trial)"]
        DuffelAPI["Duffel Flights API\n(Implemented / Dormant - No Key)"]
        BookingAPI["Booking.com API\n(RapidAPI / Catalog Fallback)"]
        GoogleMaps["Google Places & Routes\n(Live API)"]
        OpenMeteo["Open-Meteo\n(Free Live Weather)"]
        RazorpayGateway["Razorpay Payments\n(SDK Integrated / Dev Mock Bypass)"]
        GmailSMTP["Nodemailer / Gmail SMTP\n(Live Email OTP: 465)"]
        DSModels["External ML Services\n(Downstream Unconfigured / Offline)"]
    end

    subgraph DatabaseTier ["Persistence Tier (PostgreSQL + Prisma ORM)"]
        PrismaORM["Prisma Client v6 (25 Models)"]
        PG[(PostgreSQL Database)]
        MasterData["Master Catalogs:\nAirports, Airlines, Destinations,\nAttractions, Hotels, Packages, Offers"]
        UserData["User Entities:\nUsers, OTPs, Bookings, Passengers,\nPayments, Cancellations, Notifications, Trips"]
    end

    %% Client to Middleware
    UI --> Cors --> Helmet --> RateLimit --> CookieAuth

    %% Middleware to Services
    CookieAuth --> AuthSvc
    CookieAuth --> FlightSvc
    CookieAuth --> HotelSvc
    CookieAuth --> BookingSvc
    CookieAuth --> PaymentSvc
    CookieAuth --> PlacesSvc
    CookieAuth --> WeatherSvc
    CookieAuth --> DSSvc

    %% Services to External Providers
    AuthSvc -->|Real Delivery| GmailSMTP
    FlightSvc -.->|Primary Live Search| TravelportGDS
    FlightSvc -.->|Dormant Alternate| DuffelAPI
    HotelSvc -.->|Live Query| BookingAPI
    PlacesSvc -.->|Live Places| GoogleMaps
    WeatherSvc -->|Live Weather| OpenMeteo
    PaymentSvc -.->|Mock Bypass / No Live Card| RazorpayGateway
    DSSvc -.->|Proxy Request (Offline)| DSModels

    %% Services to Database
    AuthSvc --> PrismaORM
    FlightSvc -->|Classified Fallback Catalog| PrismaORM
    HotelSvc -->|Catalog Fallback| PrismaORM
    BookingSvc -->|ACID Transaction| PrismaORM
    PaymentSvc --> PrismaORM
    PlacesSvc -->|Catalog Fallback| PrismaORM
    PrismaORM --> PG
    PG --- MasterData
    PG --- UserData
```

---

## 4. Complete Workflows

### 4.1 Registration & Authentication Workflow
- **Category**: **Fully Implemented** (Email OTP live via Gmail SMTP; Phone OTP in local dev demo mode)
- **Flow**:
  1. User opens the Unified Auth Modal (`UnifiedAuth.jsx`) from any page.
  2. User selects **Mobile** or **Email** tab and submits their identifier.
  3. Backend generates a 6-digit cryptographic code (`crypto.randomInt`), hashes it with `bcrypt` (10 salt rounds), and writes an `OtpChallenge` record with a 60-second cooldown and 5–10 minute expiration.
  4. **Email Mode (Live Production)**: The OTP is dispatched via Gmail SMTP (`nodemailer` over `smtp.gmail.com:465`) directly to the user's real email inbox.
  5. **Mobile Mode (Dev Demo Mode)**: In the current development environment (`OTP_PROVIDER=dev`), no cellular carrier SMS is sent (no external SMS gateway charges). Instead, the code is stored as a bcrypt hash in PostgreSQL, and the plaintext code is returned in the API response envelope (`isDemo: true`, `testOtp`) allowing instant UI auto-fill and automated testing.
  6. User inputs digits into `OtpInputBoxes.jsx` (features immediate entry, clipboard paste support, auto-advance, and error-shake animations).
  7. On verification match (`bcrypt.compare`), the challenge is marked consumed, the user record is activated, and a signed HTTP-only JWT cookie (`smarttrip_token`) is set.
  8. New phone users without an account name are smoothly routed to **Step 3: Complete Profile** to enter their full name before accessing protected routes.

### 4.2 Google OAuth2 Workflow
- **Category**: **Fully Implemented (Google Sign-In with Mandatory Email OTP Step)**
- **Flow**:
  1. User clicks the Google Sign-In button rendered via `@react-oauth/google`.
  2. The official Google Identity Services (GIS) popup opens.
  3. On user consent, Google returns an ID token (`credential`) to the client.
  4. Client dispatches `POST /api/v1/auth/google` with `{ token }`.
  5. The backend validates the ID token server-side using Google's `OAuth2Client.verifyIdToken()` against `GOOGLE_CLIENT_ID`, ensuring verified email, correct audience, and non-expired issuance.
  6. The system finds or creates the corresponding `User` record in PostgreSQL.
  7. **Security Policy Enforcement**: Following Google token validation, the SmartTrip backend intentionally issues a mandatory email OTP verification challenge before setting the authenticated session cookie (`smarttrip_token`), establishing a verified two-step authentication barrier.

### 4.3 Flight Search & Results Workflow
- **Category**: **Fully Implemented (Multi-Provider with Dynamic Live/Demo Provenance)**
- **Flow**:
  1. User enters departure and arrival IATA airport codes, departure date, passenger count, and cabin class in `TravelSearchCard.jsx` or `FlightResults.jsx`.
  2. Client dispatches `GET /api/v1/flights/search`.
  3. `flights.service.js` inspects provider configuration:
     - **Travelport Active**: Sends air pricing search request to Travelport pre-production XML/JSON GDS using trial credentials.
     - **Duffel Implemented / Dormant**: Duffel provider logic is fully coded (`DuffelProvider.js`), but remains dormant in this environment due to unconfigured `DUFFEL_API_KEY`.
     - **Database Fallback Catalog**: If live GDS queries fail, timeout, or return unparseable schemas (classified by `shouldFallbackToDatabase.js`), the engine automatically diverts to `DatabaseFlightProvider`, querying deterministic seeded `FlightOffer` records from PostgreSQL.
  4. Response items are explicitly stamped with metadata: `source: 'Live' | 'Demo'`, `providerSource: 'travelport' | 'duffel' | 'database'`, and `isLive: boolean`.
  5. UI displays results with airline logos, flight timings, duration, stop badges, baggage allowance, and a distinct "LIVE GDS" or "DEMO" provenance pill.

### 4.4 Fare Calendar Workflow
- **Category**: **Fully Implemented**
- **Flow**:
  1. When viewing flight search results, the client requests `GET /api/v1/flights/fare-calendar`.
  2. The service queries consecutive days around the selected departure date.
  3. Returns lowest available fares per date.
  4. Frontend renders an interactive date carousel (`FareCalendarBar`) allowing travelers to spot cheaper departure dates with one click.

### 4.5 Flight Details & Fare Policy Selection
- **Category**: **Fully Implemented**
- **Flow**:
  1. Clicking "View Fares" on a flight card opens `FlightDetails.jsx` (`/flights/:id`).
  2. Displays comprehensive baggage allowances, flight segment details, refundability status, and fare tiers (Standard, Flex, Premium).
  3. Price summary sidebar calculates the base fare, mandatory airport taxes, and fees.
  4. Clicking "Continue to Passenger Details" navigates forward to `/flights/:id/passenger`.

### 4.6 Passenger Manifest Entry & Session Drafts
- **Category**: **Fully Implemented**
- **Flow**:
  1. User enters passenger names, gender, date of birth, nationality, email, mobile number, and optional passport info in `PassengerDetails.jsx` (`/flights/:id/passenger`).
  2. Form supports multiple adults, children, and infants with dynamic passenger cards.
  3. All entered fields auto-save to `sessionStorage` (`smarttrip_flight_draft_${id}`) to protect user input against accidental page reloads.
  4. Client validates passenger formats (including Indian 10-digit mobile normalization) and submits onward to `/flights/:id/addons`.

### 4.7 Flight Add-ons, Interactive Seat Selection & Ancillaries
- **Category**: **Fully Implemented**
- **Flow**:
  1. On `FlightAddons.jsx` (`/flights/:id/addons`), the passenger configures optional travel add-ons:
     - **Seat Selection**: Interactive 2D cabin seat map grid allowing individual seat picking (e.g., 12A Window, 14C Aisle, Extra Legroom) with real-time seat price accumulation.
     - **Extra Baggage**: Additional check-in baggage tier selector (+5kg, +10kg, +15kg).
     - **In-Flight Meals**: Dietary meal preference selection (Vegetarian, Non-Vegetarian, Jain, Vegan, Special Diet).
  2. Add-on totals are calculated and merged into the booking draft.
  3. Clicking "Continue to Review" navigates forward to `/flights/:id/review`.

### 4.8 Booking Review, ACID Transaction Creation & Confirmation
- **Category**: **Fully Implemented**
- **Flow**:
  1. `BookingReview.jsx` (`/flights/:id/review`) displays the complete itemized breakdown: base fare, taxes, selected seats, baggage add-ons, meals, and total payable amount.
  2. Submitting checkout posts the finalized payload to `POST /api/v1/bookings`.
  3. Backend executes an atomic PostgreSQL transaction via `prisma.$transaction()`:
     - Generates a unique booking reference (e.g., `ST-FL-17298374-9821`).
     - Creates master `Booking` record with status `PENDING`.
     - Creates `FlightBooking` with seat assignment, meal, baggage, and e-ticket number.
     - Creates individual `Passenger` records linked to the booking.
     - Creates an initial `Payment` record with status `PENDING`.
  4. User proceeds to payment completion (or mock checkout). Upon confirmation, `Booking.status` transitions to `CONFIRMED`.
  5. The confirmed booking appears in the traveler's `MyTrips.jsx` hub (`/my-trips`), and clicking it opens `TripDetails.jsx` (`/my-trips/:id`) displaying printable e-tickets, manifests, and cancellation options.

### 4.9 Hotel Search & Room Booking Workflow
- **Category**: **Fully Implemented (Booking.com API + Database Fallback)**
- **Flow**:
  1. User searches by city, check-in, check-out, and guest count on `Hotels.jsx` (`/hotels`).
  2. `hotels.service.js` attempts Booking.com API search if `BOOKING_API_KEY` is present; otherwise queries `Hotel` records in PostgreSQL.
  3. User selects a hotel to view `HotelRoomSelection.jsx` (`/hotels/:id/rooms`) with room types (Deluxe, Executive, Suite), amenities, and nightly rates.
  4. User enters guest information in `HotelGuestDetails.jsx` (`/hotels/:id/guest-details`).
  5. Reviews the booking in `HotelBookingReview.jsx` (`/hotels/:id/review`) and submits `POST /api/v1/bookings/hotel`.
  6. Creates a `Booking` linked to `HotelBooking` and `Room` entities via Prisma transaction.

### 4.10 Payment Lifecycle & Verification Workflow
- **Category**: **Fully Implemented (Razorpay SDK Integrated + Dev Mock Bypass Active)**
- **Flow**:
  1. Client calls `POST /api/v1/payments/initiate` with `{ bookingId }`.
  2. Backend:
     - If `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are configured: Initializes a live Razorpay Order via SDK and returns `{ orderId, amount, currency, keyId }`.
     - In current deployment (keys unconfigured): Sets `mock: true` and returns a pending mock payment record.
  3. Client:
     - In production: Opens official Razorpay Checkout modal.
     - In development mode: Displays a development mock payment confirmation button.
  4. Verification: Client sends `POST /api/v1/payments/verify`.
     - For live Razorpay: Computes HMAC SHA-256 of `order_id + "|" + payment_id` against `RAZORPAY_KEY_SECRET` and validates signature.
     - For dev mode: Validates `devBypass: true`. Real bank cards or UPI channels are not processed or settled.
  5. On verification success: Updates `Payment.status = COMPLETED`, `Booking.status = CONFIRMED`, and creates an in-app `Notification`.
  6. Webhook support: `POST /api/v1/payments/webhook` processes asynchronous payment status notifications from Razorpay when active.

### 4.11 Cancellation & Refund Workflow
- **Category**: **Fully Implemented**
- **Flow**:
  1. User clicks "Cancel Booking" on an eligible confirmed reservation in `TripDetails.jsx` (`/my-trips/:id`).
  2. Client dispatches `PATCH /api/v1/bookings/:id/cancel` with optional cancellation reason.
  3. Backend executes atomic transaction (`bookings.service.js`):
     - Acquires lock on the booking record.
     - Checks if already cancelled.
     - Updates `Booking.status = CANCELLED`.
     - Creates `Cancellation` record with status `REQUESTED` or `PROCESSED`.
     - Marks completed payments with `refundStatus = 'PENDING'`.
  4. Triggers `paymentService.refundPayment(payment)`:
     - If live Razorpay transaction: Dispatches refund API call to Razorpay.
     - If mock/dev transaction: Instantly marks `refundStatus = 'COMPLETED'`.
  5. Dispatches an automated in-app notification to the user inbox.

---

## 5. Database Documentation

### 5.1 Relational Architecture & Entity Overview
The database is built on PostgreSQL and orchestrated by Prisma ORM (`backend/prisma/schema.prisma`). It consists of **25 models** organized into four functional groups:
1. **Core Auth & Administration (3 models)**: `User`, `OtpChallenge`, `Notification`
2. **Bookings & Financial Transactions (7 models)**: `Booking`, `FlightBooking`, `HotelBooking`, `PackageBooking`, `Passenger`, `Payment`, `Cancellation`
3. **Master Catalog & Inventory (9 models)**: `Airport`, `Airline`, `FlightOffer`, `Destination`, `Attraction`, `Hotel`, `Room`, `HolidayPackage`, `HolidayPackageDay`
4. **User Personalization & Trips (6 models)**: `Trip`, `TripDay`, `TripActivity`, `Wishlist`, `UserPreference`, `SearchHistory`

### 5.2 Key Models & Structural Schema

#### 1. User & Authentication
- **`User`**:
  - `id` (UUID, PK)
  - `name` (String)
  - `username` (String?, Unique)
  - `email` (String, Unique, Indexed)
  - `passwordHash` (String?)
  - `googleId` (String?, Unique)
  - `phone` (String?)
  - `role` (Enum: `USER`, `ADMIN`)
  - `isEmailVerified`, `isPhoneVerified`, `isActive` (Booleans)
  - `createdAt`, `updatedAt` (Timestamps)
- **`OtpChallenge`**:
  - `id` (UUID, PK)
  - `identifier` (String, Indexed) - Email address or E.164 phone number
  - `purpose` (String) - `'LOGIN'` or `'REGISTRATION'`
  - `otpHash` (String) - Bcrypt hash of 6-digit code
  - `expiresAt` (DateTime) - Expiration timestamp
  - `attempts` (Int, Default: 0), `maxAttempts` (Int, Default: 3 or 5)
  - `consumedAt` (DateTime?, Nullable) - Enforces single-use semantics

#### 2. Booking & Financial Records
- **`Booking`**:
  - `id` (UUID, PK)
  - `userId` (UUID, FK -> `User.id`)
  - `bookingReference` (String, Unique) - e.g., `ST-FL-17298374-9821`
  - `type` (Enum: `FLIGHT`, `HOTEL`, `PACKAGE`)
  - `status` (Enum: `PENDING`, `CONFIRMED`, `CANCELLED`)
  - `totalAmount` (Decimal(10,2))
  - `currency` (String, Default: "USD" or "INR")
- **`FlightBooking`**:
  - `id` (UUID, PK), `bookingId` (UUID, Unique, FK -> `Booking.id`)
  - `flightNumber`, `departureLocation`, `arrivalLocation` (Strings)
  - `departureTime`, `arrivalTime` (DateTimes)
  - `seat`, `meal`, `fareClass` (Strings?)
  - `extraBaggageKg` (Int?), `addOnsTotal` (Decimal(10,2))
  - `smartTripTicketId` (String?, Unique)
  - `flightOfferId` (UUID?, FK -> `FlightOffer.id`)
- **`Payment`**:
  - `id` (UUID, PK), `bookingId` (UUID, FK -> `Booking.id`)
  - `paymentProvider` (String?) - e.g., "razorpay" or "mock"
  - `transactionId`, `razorpayOrderId`, `razorpayPaymentId`, `razorpayRefundId` (Strings?, Unique)
  - `amount` (Decimal(10,2)), `currency` (String)
  - `status` (Enum: `PENDING`, `COMPLETED`, `FAILED`, `REFUNDED`)
  - `refundStatus` (String?), `refundError` (String?)
- **`Cancellation`**:
  - `id` (UUID, PK), `bookingId` (UUID, Unique, FK -> `Booking.id`)
  - `reason` (String?)
  - `status` (Enum: `REQUESTED`, `APPROVED`, `REJECTED`, `PROCESSED`)
  - `refundAmount` (Decimal(10,2))

#### 3. Itinerary & Custom Trip Planning
- **`Trip`**:
  - `id` (UUID, PK), `userId` (UUID, FK -> `User.id`)
  - `title` (String), `destinationId` (UUID?, FK -> `Destination.id`)
  - `startDate`, `endDate` (DateTimes?)
- **`TripDay`**:
  - `id` (UUID, PK), `tripId` (UUID, FK -> `Trip.id`)
  - `dayNumber` (Int), `date` (DateTime?)
  - `@@unique([tripId, dayNumber])`
- **`TripActivity`**:
  - `id` (UUID, PK), `tripDayId` (UUID, FK -> `TripDay.id`)
  - `title`, `description`, `activityType` ("Flight", "Hotel", "Attraction", "Custom")
  - `startTime`, `endTime` (DateTimes?), `sortOrder` (Int)
  - `attractionId` (UUID?, FK -> `Attraction.id`), `hotelId` (UUID?, FK -> `Hotel.id`)

### 5.3 Booking & Payment Data Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as Traveler
    participant UI as SmartTrip Client
    participant API as Booking Controller
    participant Svc as Booking & Payment Service
    participant DB as PostgreSQL (Prisma)
    participant Gateway as Razorpay / Dev Mock Bypass

    User->>UI: Selects Flight -> Enters Passengers -> Chooses Add-ons/Seats -> Reviews Booking
    UI->>API: POST /api/v1/bookings (Flight + Passengers + Addons)
    API->>Svc: createFlightBooking(userId, flightId, passengerData, addOns)
    Svc->>DB: prisma.$transaction (Create Booking[PENDING] + Passenger[] + Payment[PENDING])
    DB-->>Svc: Booking Record Created
    Svc-->>UI: Returns Booking Details & Reference

    User->>UI: Clicks "Proceed to Payment"
    UI->>API: POST /api/v1/payments/initiate { bookingId }
    API->>Gateway: Create Order (Razorpay SDK or Dev Mock Bypass)
    Gateway-->>API: Order ID & Payment Session / Mock Envelope
    API-->>UI: { orderId, amount, keyId }

    User->>UI: Completes Payment / Bypasses in Dev
    UI->>API: POST /api/v1/payments/verify { signature / devBypass }
    API->>Svc: verifyPayment(bookingId, verificationData)
    Svc->>DB: prisma.$transaction:
    Note over Svc,DB: 1. Set Payment.status = COMPLETED<br/>2. Set Booking.status = CONFIRMED<br/>3. Create Notification record
    DB-->>Svc: Transaction Committed
    Svc-->>UI: Confirmed Booking Response
    UI->>User: Displays E-Ticket & Confirmation Receipt
```

---
## 6. Screenshots Checklist for Academic Paper

Below is the verified checklist of functional user interface screens to capture for the paper figures and evaluation section:

| Screen # | Module / Page Name | Exact Client Route | What It Demonstrates | Operational Status & Access Requirements |
| :---: | :--- | :--- | :--- | :--- |
| **FIG-01** | Landing & Search Dashboard | `/dashboard` | Multi-category travel search card (Flights, Hotels, Packages, Itineraries), recent searches, hero banner. | **Functional (Public Route)** |
| **FIG-02** | Unified Auth Modal (Step 1) | `/dashboard` (Modal) | Phone-first OTP entry, country calling code picker (`+91`), Mobile/Email tabs, Google icon button, travel carousel. | **Functional (Public Modal)** |
| **FIG-03** | OTP Verification (Step 2) | `/dashboard` (Modal) | 6-digit animated OTP input boxes, demo auto-fill badge, resend timer, number change action. | **Functional (Public Modal - Dev Auto-Fill)** |
| **FIG-04** | Profile Completion (Step 3) | `/dashboard` (Modal) | Name-only profile setup for newly registered phone users without passwords. | **Functional (Public Modal - New Phone Users)** |
| **FIG-05** | Flight Search Results | `/flights` | Airline cards, pricing, live vs. demo badges, stops, duration, and airport autocomplete. | **Functional (Protected Route — Requires User Login)** |
| **FIG-06** | Dynamic Fare Calendar | `/flights` | Fare calendar bar highlighting lowest available price options across consecutive dates. | **Functional (Protected Route — Requires User Login)** |
| **FIG-07** | Flight Details & Policy Review | `/flights/:id` | Detailed baggage allowances, cancellation terms, fare tier comparison. | **Functional (Protected Route — Requires User Login)** |
| **FIG-08** | Passenger Manifest Entry | `/flights/:id/passenger` | Form for adult/child passenger details, nationality, and contact info (with sessionStorage auto-save). | **Functional (Protected Route — Requires User Login)** |
| **FIG-09** | Flight Add-ons & Seat Grid | `/flights/:id/addons` | Interactive 2D seat map grid, baggage upgrade selector, and meal preference options. | **Functional (Protected Route — Requires User Login)** |
| **FIG-10** | Itemized Booking Review | `/flights/:id/review` | Breakdown of base fare, taxes, seat/meal add-on totals, and final checkout button. | **Functional (Protected Route — Requires User Login)** |
| **FIG-11** | Hotel Catalog & Filter Grid | `/hotels` | Hotel cards, star ratings, review scores, price per night, and search filters. | **Functional (Protected Route — Requires User Login)** |
| **FIG-12** | Hotel Room Selection | `/hotels/:id/rooms` | Room options (Deluxe, Suite), guest capacity, meal plans, and bed configs. | **Functional (Protected Route — Requires User Login)** |
| **FIG-13** | Holiday Packages Marketplace | `/packages` | Multi-day package tour cards, inclusions, day itineraries, and pricing. | **Functional (Protected Route — Requires User Login)** |
| **FIG-14** | Interactive Trip Planner | `/plan` | Itinerary builder organizing day-by-day activities, destination attractions, and custom notes. | **Functional (Protected Route — Requires User Login)** |
| **FIG-15** | User Itinerary & Booking Hub | `/my-trips` | User bookings categorized into Upcoming, Completed, and Cancelled trips. | **Functional (Protected Route — Requires User Login)** |
| **FIG-16** | Comprehensive Trip Details | `/my-trips/:id` | Printable e-ticket, passenger vouchers, invoice breakdown, and Cancellation CTA. | **Functional (Protected Route — Requires User Login)** |
| **FIG-17** | Admin Overview Dashboard | `/admin` | Key performance indicators: total bookings, platform revenue, user growth, inventory metrics. | **Functional (Admin Protected Route — Requires ADMIN Role)** |
| **FIG-18** | Admin Bookings & Flights Audit | `/admin/bookings`, `/admin/flights` | Relational table views for operational auditing of flight offers and reservations. | **Functional (Admin Protected Route — Requires ADMIN Role)** |

> [!IMPORTANT]
> **Capture Prerequisites for Screenshots**:
> - **Public Routes (FIG-01 to FIG-04)**: Directly accessible in any browser without authentication.
> - **Protected User Routes (FIG-05 to FIG-16)**: Wrapped inside `<ProtectedRoute>`. Accessing these routes requires an active authenticated session (JWT cookie `smarttrip_token`). Unauthenticated visits redirect to `/dashboard` and trigger the Auth Modal.
> - **Admin Protected Routes (FIG-17 to FIG-18)**: Wrapped inside `<AdminProtectedRoute>`. Access requires an authenticated user with `role: 'ADMIN'`. Non-admin users are denied access and redirected.

---

## 7. Source Code Guide

Key source code files in the repository recommended for academic review and technical presentation:

### 7.1 Frontend Architecture (`frontend/src/`)
- `App.jsx`: Master client router defining public routes, protected user routes (`ProtectedRoute`), and admin boundaries (`AdminProtectedRoute`).
- `components/auth/UnifiedAuth.jsx`: Core unified authentication component implementing phone/email OTP, GIS Google authentication, demo mode badges, and profile completion.
- `components/auth/OtpInputBoxes.jsx`: Custom 6-digit OTP input component with immediate digit entry, clipboard support, focus advancement, and error-shake animations.
- `components/layout/AuthLayout.jsx`: Split-panel presentation layout featuring the 3-image travel carousel with synchronized text and 4s crossfade.
- `pages/FlightResults.jsx`: Flight comparison search interface supporting filtering, price sorting, and dynamic live/demo badges.
- `pages/FlightDetails.jsx`: Flight fare tier selection and baggage policy review screen.
- `pages/PassengerDetails.jsx`: Dynamic passenger manifest form with `sessionStorage` draft persistence and mobile normalization.
- `pages/FlightAddons.jsx`: Interactive 2D seat map selection grid, extra baggage calculator, and meal preference selector.
- `pages/BookingReview.jsx`: Itemized financial checkout screen integrating payment initiation and confirmation triggers.
- `pages/TripDetails.jsx`: Comprehensive booking details view displaying e-tickets, passenger manifests, and cancellation workflows.
- `pages/PlanTrip.jsx`: Multi-day itinerary creator linking destination attractions and custom user activities.
- `services/api.js`: Centralized Axios configuration enforcing HTTP-only credential sharing and global response unwrapping.

### 7.2 Backend Controllers, Routes & Services (`backend/src/`)
- `app.js`: Application factory configuring Helmet, CORS origin resolution, request loggers, rate limiters, and route mounts.
- `modules/auth/auth.controller.js` & `auth.otp.js`: Cryptographic OTP challenge generator, bcrypt verification, cooldown enforcement, and Google OAuth ID-token verification.
- `modules/flights/flights.service.js`: Provider factory strategy querying Travelport GDS, Duffel API, or `DatabaseFlightProvider` with fallback resilience.
- `modules/flights/providers/TravelportProvider.js`: Enterprise GDS integration handling XML/JSON air search and catalog pricing in pre-production mode.
- `modules/flights/providers/DuffelProvider.js`: Alternate flight aggregator integration using `@duffel/api` (implemented; dormant without API key).
- `modules/flights/providers/DatabaseFlightProvider.js`: Seeded database fallback engine ensuring 100% deterministic flight availability during testing.
- `modules/bookings/bookings.service.js`: ACID transaction engine managing multi-product reservations, passenger creation, and atomic cancellations.
- `modules/payments/payments.service.js`: Payment lifecycle manager handling Razorpay order creation, HMAC SHA-256 signature verification, and mock bypass modes.
- `modules/places/places.service.js`: Google Places (New) and Routes API client with fallback to database airport and city catalogs.
- `modules/weather/weather.service.js`: Free Open-Meteo weather integration decoding WMO weather codes for travel destinations.
- `modules/data-science/clients/dataScienceClient.js`: Secure HTTP proxy client connecting SmartTrip to external recommendation and price intelligence models.

### 7.3 Data & Testing Artifacts
- `backend/prisma/schema.prisma`: Complete data definition language (DDL) describing 25 relational models, enums, indexes, and cascades.
- `backend/test-auth-otp-and-flights.mjs`: Primary 15/15 automated regression suite validating disposable email blocking, OTP cooldowns, flight search determinism, and token validation.
- `backend/cancellation-refund-smoke.mjs`: End-to-end transaction test validating booking cancellations, refund status transitions, and audit records.

---

## 8. Limitations & Future Scope

### 8.1 Current Limitations (Academic Transparency)
1. **Phone OTP Delivery Mode (Dev Demo Mode)**:
   - Operates in development demo mode (`OTP_PROVIDER=dev`).
   - The 6-digit verification code is generated via `crypto.randomInt` and hashed with `bcrypt` (10 rounds) in PostgreSQL (`OtpChallenge`), ensuring full cryptographic flow.
   - However, no cellular carrier SMS is dispatched over telecom networks (no Twilio/AWS SNS carrier gateway active). The code is returned in the API response envelope (`isDemo: true`, `testOtp`) for client UI auto-fill and testing.
2. **Google OAuth2 Two-Step Enforcement**:
   - Google Sign-In is authenticated via official Google Identity Services and validated on the backend with `google-auth-library`.
   - The backend intentionally enforces an email OTP verification challenge following Google login before issuing the authenticated session cookie (`smarttrip_token`).
3. **Flight GDS & Provider Status**:
   - The primary active live flight provider (`TravelportProvider`) connects to the **pre-production / trial environment**. Real passenger PNR issuance is simulated via trial credentials or the PostgreSQL fallback catalog.
   - The Duffel provider is implemented in code (`DuffelProvider.js`), but remains dormant in this deployment environment because `DUFFEL_API_KEY` is not populated.
   - Deterministic search continuity is backed by `DatabaseFlightProvider` when live GDS queries fail or timeout.
4. **Payment Gateway & Processing**:
   - The Razorpay SDK is fully integrated with HMAC SHA-256 signature verification in `payments.service.js`.
   - However, in the current test environment, `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are unconfigured. The platform runs in `mode: 'MOCK'` with `PAYMENT_DEV_BYPASS_ENABLED=true`.
   - Real credit/debit bank cards or UPI channels have not been processed or settled; transactions complete via the development mock bypass endpoint (`devBypass: true`).
5. **Data Science Microservices**:
   - The SmartTrip backend provides an authenticated reverse proxy (`dataScienceClient.js`) exposing `/recommend`, `/price-intelligence`, `/trip-plan`, and `/analytics` with timeout handling via `AbortController` and `x-ds-service-key` headers.
   - However, downstream machine learning inference microservices (e.g., Python FastAPI models) are currently unconfigured/offline in this environment. Calls to proxy endpoints gracefully yield HTTP 503 Service Unavailable by design. No live ML inference is currently executed.
6. **Hotel Live Booking**:
   - Hotel inventory searches Booking.com API when configured, but reservations are persisted within the local database catalog rather than executing merchant charges on Booking.com.

### 8.2 Future Scope & Proposed Enhancements
1. **Zero-Cost Production SMS**:
   - Implement **Firebase Phone Authentication (Spark Free Tier)**, utilizing client-side reCAPTCHA and `firebase-admin` token verification on the backend to achieve **10,000 free monthly carrier SMS verifications**.
2. **Full Live GDS Production Ticketing**:
   - Transition Travelport credentials from pre-production to an accredited IATA/ARC travel agency production gateway for live ticket issuance.
3. **Embedded Machine Learning Models**:
   - Deploy lightweight ONNX or Python FastAPI microservices implementing collaborative filtering for personalized travel packages and LSTM/XGBoost models for flight price trend forecasting.
4. **Multi-Currency Dynamic Conversion**:
   - Integrate open exchange-rate APIs to support real-time currency toggling (INR, USD, EUR, GBP, AED) across all booking stages.

---
*End of Technical Reference Document.*

