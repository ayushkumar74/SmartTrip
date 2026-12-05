// prisma/seed.js
// Idempotent seed script for SmartTrip complete demo environment.
// Safe to run multiple times — preserves existing user accounts and bookings,
// uses upsert / composite-key deduplication, and never deletes database tables.
// Run via: node prisma/seed.js  (or: npx prisma db seed)

import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { AIRPORTS_DATA } from './data/airports.js';
import { AIRLINES_DATA, DESTINATIONS_DATA, HOTELS_DATA, PACKAGES_DATA } from './data/masterData.js';
import { DEMO_FLIGHT_TEMPLATES } from './data/demoFlights.js';

const prisma = new PrismaClient();

const DEMO_FLIGHT_WINDOW_DAYS = 30;
const DEMO_USER_EMAIL = 'demo.traveler@smarttrip.com';
const DEMO_USER_PASSWORD = process.env.SMARTTRIP_DEMO_PASSWORD || 'SmartTripDemo@2026';

async function main() {
  console.log('🌱 Starting SmartTrip complete demo seed...\n');

  // ── 1. AIRPORTS ──────────────────────────────────────────────────────────
  console.log(`📍 Seeding ${AIRPORTS_DATA.length} airports...`);
  let airportCount = 0;
  for (const airport of AIRPORTS_DATA) {
    await prisma.airport.upsert({
      where: { iataCode: airport.iataCode },
      update: {
        name: airport.name,
        city: airport.city,
        country: airport.country,
        countryCode: airport.countryCode,
        latitude: airport.latitude,
        longitude: airport.longitude,
        elevation: airport.elevation,
        type: airport.type,
        icaoCode: airport.icaoCode,
      },
      create: {
        iataCode: airport.iataCode,
        icaoCode: airport.icaoCode,
        name: airport.name,
        city: airport.city,
        country: airport.country,
        countryCode: airport.countryCode,
        latitude: airport.latitude,
        longitude: airport.longitude,
        elevation: airport.elevation,
        type: airport.type,
      },
    });
    airportCount++;
  }
  console.log(`   ✅ ${airportCount} airports upserted.\n`);

  // ── 2. AIRLINES ───────────────────────────────────────────────────────────
  console.log(`✈️  Seeding ${AIRLINES_DATA.length} airlines...`);
  const airlineMap = new Map();
  for (const airline of AIRLINES_DATA) {
    const record = await prisma.airline.upsert({
      where: { iataCode: airline.iataCode },
      update: { name: airline.name, country: airline.country, icaoCode: airline.icaoCode, active: true },
      create: {
        iataCode: airline.iataCode,
        icaoCode: airline.icaoCode,
        name: airline.name,
        country: airline.country,
        logoUrl: airline.logoUrl,
        active: true,
      },
    });
    airlineMap.set(record.iataCode, record.id);
  }
  console.log(`   ✅ ${airlineMap.size} airlines upserted.\n`);

  // ── 3. DESTINATIONS + ATTRACTIONS ─────────────────────────────────────────
  console.log(`🗺️  Seeding ${DESTINATIONS_DATA.length} destinations & attractions...`);
  let destCount = 0;
  let attrCount = 0;
  for (const dest of DESTINATIONS_DATA) {
    const { attractions, ...destData } = dest;

    const created = await prisma.destination.upsert({
      where: { name_country: { name: destData.name, country: destData.country } },
      update: {
        description: destData.description,
        imageUrl: destData.imageUrl,
        region: destData.region,
        bestTime: destData.bestTime,
        budgetINR: destData.budgetINR,
        themes: destData.themes,
        latitude: destData.latitude,
        longitude: destData.longitude,
        countryCode: destData.countryCode,
      },
      create: { ...destData },
    });
    destCount++;

    if (attractions && attractions.length > 0) {
      for (const attr of attractions) {
        const existing = await prisma.attraction.findFirst({
          where: { name: attr.name, destinationId: created.id },
        });
        if (!existing) {
          await prisma.attraction.create({
            data: {
              destinationId: created.id,
              name: attr.name,
              category: attr.category,
              description: attr.description || null,
              latitude: attr.latitude || null,
              longitude: attr.longitude || null,
              entryFeeINR: attr.entryFeeINR || null,
              rating: attr.rating || null,
            },
          });
          attrCount++;
        }
      }
    }
  }
  console.log(`   ✅ ${destCount} destinations upserted, ${attrCount} new attractions created.\n`);

  // ── 4. HOTELS + ROOMS ────────────────────────────────────────────────────
  console.log(`🏨 Seeding ${HOTELS_DATA.length} hotels & rooms...`);
  let hotelCreated = 0;
  let hotelUpdated = 0;
  let roomCreated = 0;
  for (const hotelData of HOTELS_DATA) {
    const { rooms, ...hotel } = hotelData;

    const existing = await prisma.hotel.findFirst({
      where: { name: hotel.name, city: hotel.city },
    });

    let hotelRecord;
    if (existing) {
      hotelRecord = await prisma.hotel.update({
        where: { id: existing.id },
        data: {
          country: hotel.country,
          address: hotel.address,
          latitude: hotel.latitude,
          longitude: hotel.longitude,
          starRating: hotel.starRating,
          reviewScore: hotel.reviewScore,
          reviewCount: hotel.reviewCount,
          amenities: hotel.amenities,
          description: hotel.description,
          tag: hotel.tag,
          distanceInfo: hotel.distanceInfo,
          highlight: hotel.highlight,
          imageUrl: hotel.imageUrl,
          active: true,
        },
      });
      hotelUpdated++;
    } else {
      hotelRecord = await prisma.hotel.create({ data: { ...hotel, active: true } });
      hotelCreated++;
    }

    if (rooms && rooms.length > 0) {
      for (const room of rooms) {
        const existingRoom = await prisma.room.findFirst({
          where: { hotelId: hotelRecord.id, name: room.name },
        });
        if (existingRoom) {
          await prisma.room.update({
            where: { id: existingRoom.id },
            data: {
              description: room.description,
              maxGuests: room.maxGuests,
              pricePerNightINR: room.pricePerNightINR,
              cancellation: room.cancellation,
              amenities: room.amenities,
              available: true,
            },
          });
        } else {
          await prisma.room.create({
            data: { hotelId: hotelRecord.id, ...room, available: true },
          });
          roomCreated++;
        }
      }
    }
  }
  console.log(`   ✅ Hotels: ${hotelCreated} created, ${hotelUpdated} updated; ${roomCreated} new rooms created.\n`);

  // ── 5. HOLIDAY PACKAGES + ITINERARY ────────────────────────────────────
  console.log(`📦 Seeding ${PACKAGES_DATA.length} holiday packages...`);
  let pkgCreated = 0;
  let pkgUpdated = 0;
  let itineraryCount = 0;
  for (const pkgData of PACKAGES_DATA) {
    const { itinerary, ...pkg } = pkgData;

    const existingPkg = await prisma.holidayPackage.findFirst({
      where: { name: pkg.name, destination: pkg.destination },
    });

    let pkgRecord;
    if (existingPkg) {
      pkgRecord = await prisma.holidayPackage.update({
        where: { id: existingPkg.id },
        data: {
          country: pkg.country,
          durationDays: pkg.durationDays,
          priceINR: pkg.priceINR,
          imageUrl: pkg.imageUrl,
          description: pkg.description,
          highlights: pkg.highlights,
          inclusions: pkg.inclusions,
          exclusions: pkg.exclusions,
          tag: pkg.tag,
          rating: pkg.rating,
          reviewCount: pkg.reviewCount,
          active: true,
        },
      });
      pkgUpdated++;
    } else {
      pkgRecord = await prisma.holidayPackage.create({ data: { ...pkg, active: true } });
      pkgCreated++;
    }

    if (itinerary && itinerary.length > 0) {
      for (const day of itinerary) {
        await prisma.holidayPackageDay.upsert({
          where: { packageId_dayNumber: { packageId: pkgRecord.id, dayNumber: day.dayNumber } },
          update: { title: day.title, description: day.description, activities: day.activities },
          create: { packageId: pkgRecord.id, ...day },
        });
        itineraryCount++;
      }
    }
  }
  console.log(`   ✅ Packages: ${pkgCreated} created, ${pkgUpdated} updated; ${itineraryCount} itinerary days upserted.\n`);

  // ── 6. DEMO FLIGHT OFFERS (30-day rolling window, idempotent) ─────────────
  console.log(`🛫 Seeding ${DEMO_FLIGHT_TEMPLATES.length} daily demo flight templates across ${DEMO_FLIGHT_WINDOW_DAYS} rolling days...`);
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const endUtc = new Date(todayUtc);
  endUtc.setUTCDate(endUtc.getUTCDate() + DEMO_FLIGHT_WINDOW_DAYS + 2);

  const existingOffers = await prisma.flightOffer.findMany({
    where: {
      departureTime: {
        gte: todayUtc,
        lte: endUtc,
      },
    },
    select: {
      flightNumber: true,
      departureIata: true,
      arrivalIata: true,
      departureTime: true,
    },
  });

  const existingKeySet = new Set(
    existingOffers.map(
      (o) => `${o.flightNumber}_${o.departureIata}_${o.arrivalIata}_${o.departureTime.toISOString()}`
    )
  );

  const candidateFlights = [];
  for (let offset = 0; offset < DEMO_FLIGHT_WINDOW_DAYS; offset += 1) {
    const flightDay = new Date(todayUtc);
    flightDay.setUTCDate(flightDay.getUTCDate() + offset);
    const year = flightDay.getUTCFullYear();
    const month = flightDay.getUTCMonth();
    const date = flightDay.getUTCDate();

    for (const tpl of DEMO_FLIGHT_TEMPLATES) {
      const airlineId = airlineMap.get(tpl.airlineCode);
      if (!airlineId) {
        throw new Error(`Missing airline record for IATA code ${tpl.airlineCode}`);
      }

      const departureTime = new Date(Date.UTC(year, month, date, tpl.depHour, tpl.depMin, 0));
      let arrivalTime;
      if (typeof tpl.arrHour === 'number' && typeof tpl.arrMin === 'number') {
        arrivalTime = new Date(Date.UTC(year, month, date + (tpl.arrDayOffset || 0), tpl.arrHour, tpl.arrMin, 0));
      } else {
        arrivalTime = new Date(departureTime.getTime() + tpl.durationMinutes * 60_000);
      }

      if (!(arrivalTime > departureTime)) {
        throw new Error(`Invalid flight schedule for ${tpl.flightNumber} (${tpl.departureIata}->${tpl.arrivalIata}): arrival must follow departure`);
      }

      const key = `${tpl.flightNumber}_${tpl.departureIata}_${tpl.arrivalIata}_${departureTime.toISOString()}`;
      if (!existingKeySet.has(key)) {
        existingKeySet.add(key);
        candidateFlights.push({
          airlineId,
          flightNumber: tpl.flightNumber,
          departureIata: tpl.departureIata,
          arrivalIata: tpl.arrivalIata,
          departureTime,
          arrivalTime,
          durationMinutes: tpl.durationMinutes,
          stops: tpl.stops,
          cabinClass: tpl.cabinClass,
          availableSeats: tpl.availableSeats,
          priceINR: tpl.priceINR,
          baggageAllowance: tpl.baggageAllowance,
          cabinBaggageKg: tpl.cabinBaggageKg,
          cabinBaggagePieces: tpl.cabinBaggagePieces,
          checkInBaggageKg: tpl.checkInBaggageKg,
          checkInBaggagePieces: tpl.checkInBaggagePieces,
          active: true,
        });
      }
    }
  }

  let flightInserted = 0;
  const BATCH_SIZE = 400;
  for (let i = 0; i < candidateFlights.length; i += BATCH_SIZE) {
    const chunk = candidateFlights.slice(i, i + BATCH_SIZE);
    const result = await prisma.flightOffer.createMany({
      data: chunk,
      skipDuplicates: true,
    });
    flightInserted += result.count;
  }
  console.log(`   ✅ ${flightInserted} new demo flight offers inserted (${existingOffers.length} already present in window).\n`);

  // ── 7. DEMO USER ACCOUNT (Non-destructive, hashed password) ───────────────
  console.log(`👤 Ensuring verified demo user (${DEMO_USER_EMAIL})...`);
  let demoUser = await prisma.user.findUnique({ where: { email: DEMO_USER_EMAIL } });
  if (!demoUser) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(DEMO_USER_PASSWORD, salt);
    demoUser = await prisma.user.create({
      data: {
        name: 'Demo Traveler',
        username: 'demo_traveler',
        email: DEMO_USER_EMAIL,
        passwordHash,
        phone: '+919876543210',
        role: 'USER',
        isActive: true,
        isEmailVerified: true,
        isPhoneVerified: true,
      },
    });
    console.log(`   ✅ Demo user created (${DEMO_USER_EMAIL}).`);
  } else {
    if (!demoUser.username) {
      demoUser = await prisma.user.update({
        where: { id: demoUser.id },
        data: { username: 'demo_traveler' },
      });
    }
    console.log(`   ℹ️  Demo user already exists (${DEMO_USER_EMAIL}) — preserved.`);
  }

  await prisma.userPreference.upsert({
    where: { userId: demoUser.id },
    update: {},
    create: {
      userId: demoUser.id,
      travelStyles: ['Beach', 'Culture', 'Mountains'],
      budgetLevel: 'Mid-range',
      bookingNotifications: true,
      paymentNotifications: true,
      tripNotifications: true,
    },
  });

  const demoTripCount = await prisma.trip.count({ where: { userId: demoUser.id } });
  if (demoTripCount === 0) {
    const goaDest = await prisma.destination.findFirst({ where: { name: 'Goa', country: 'India' } });
    const startDate = new Date(todayUtc);
    startDate.setUTCDate(startDate.getUTCDate() + 10);
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 3);

    const createdTrip = await prisma.trip.create({
      data: {
        userId: demoUser.id,
        title: 'Goa Weekend Escape (Demo Itinerary)',
        destinationId: goaDest?.id || null,
        startDate,
        endDate,
      },
    });
    const day1 = await prisma.tripDay.create({
      data: { tripId: createdTrip.id, dayNumber: 1, date: startDate },
    });
    await prisma.tripActivity.createMany({
      data: [
        { tripDayId: day1.id, title: 'Arrive at Goa Airport & Hotel Check-in', activityType: 'Flight', sortOrder: 0 },
        { tripDayId: day1.id, title: 'Sunset at Baga Beach', activityType: 'Attraction', sortOrder: 1 },
      ],
    });
    console.log('   ✅ Sample planned itinerary seeded for demo user.');
  }

  console.log('\n🎉 SmartTrip complete demo seed finished!');
  console.log('\n📊 Database Summary:');
  console.log(`   Airports:             ${await prisma.airport.count()}`);
  console.log(`   Airlines:             ${await prisma.airline.count()}`);
  console.log(`   Flight Offers (all):  ${await prisma.flightOffer.count()}`);
  console.log(`   Flight Offers (future): ${await prisma.flightOffer.count({ where: { active: true, departureTime: { gte: todayUtc } } })}`);
  console.log(`   Destinations:         ${await prisma.destination.count()}`);
  console.log(`   Attractions:          ${await prisma.attraction.count()}`);
  console.log(`   Hotels:               ${await prisma.hotel.count()}`);
  console.log(`   Rooms:                ${await prisma.room.count()}`);
  console.log(`   Packages:             ${await prisma.holidayPackage.count()}`);
  console.log(`   Itinerary Days:       ${await prisma.holidayPackageDay.count()}`);
  console.log(`   Users:                ${await prisma.user.count()}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
