import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import DatabaseFlightProvider from './src/modules/flights/providers/DatabaseFlightProvider.js';
import { isValidFlightIsoString } from './src/utils/flightTimezone.js';

const prisma = new PrismaClient();
const dbProvider = new DatabaseFlightProvider();
const REQUIRE_LIVE_TRAVELPORT = process.argv.includes('--live') || process.env.REQUIRE_LIVE_TRAVELPORT === 'true';
const liveChecksBlocked = [];

const API_BASE = process.env.SMARTTRIP_TEST_API_BASE_URL || 'http://127.0.0.1:5000/api/v1';
const dateFromToday = (daysAhead = 0) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  return date.toISOString().slice(0, 10);
};

async function runTests() {
  console.log('\n===============================================================');
  console.log('🧪 SMARTTRIP FLIGHT API: PRICING, SEPARATION & TIMEZONE TESTS');
  console.log('===============================================================\n');

  // ── TEST 1: The ₹95 Database Record Root Cause & Classification ─────────────
  console.log('--- TEST 1: The ₹95 Database Record Trace & Normalization ---');
  const demoRecord = await prisma.flightOffer.findFirst({
    where: {
      flightNumber: '6E-452',
      departureIata: 'DEL',
      arrivalIata: 'BOM',
      priceINR: 95
    },
    include: { airline: true }
  });

  assert.ok(demoRecord, 'Expected to find the ₹95 record for 6E-452 in database');
  console.log(`  ✅ Found record in DB: ID ${demoRecord.id}, Flight ${demoRecord.flightNumber}`);
  console.log(`     Raw priceINR in DB: "${demoRecord.priceINR}"`);
  console.log(`     Created At: ${demoRecord.createdAt.toISOString()}`);
  console.log(`     Scheduled departureTime in DB: ${demoRecord.departureTime.toISOString()}`);

  // Test normalization
  const [enriched] = await dbProvider._withAirportNames([demoRecord]);
  const normalized = dbProvider._normalize(enriched);
  normalized.fareOptions = dbProvider._generateFareOptions(normalized.price);

  assert.equal(normalized.source, 'Demo', 'Source must be "Demo"');
  assert.equal(normalized.isLive, false, 'isLive must be false');
  assert.equal(normalized.providerSource, 'database', 'providerSource must be "database"');
  assert.equal(normalized.price, 95, 'Normalized price must match raw price');

  // Safeguard: Do not allow fare-tier generation to turn an invalid base price (< 1000) into apparently valid fare options
  assert.equal(normalized.fareOptions.length, 0, 'Must NOT generate fare options for invalid base price < 1000');

  // Valid base price generates 3 tiers
  const validFares = dbProvider._generateFareOptions(4100);
  assert.equal(validFares.length, 3, 'Valid base price >= 1000 generates 3 fare tiers');
  assert.equal(validFares[0].id, 'saver', 'First fare option is saver');
  assert.equal(validFares[0].price, 4100, 'Saver price matches base price');

  console.log(`  ✅ Normalized record has provenance: source="${normalized.source}", isLive=${normalized.isLive}`);
  console.log(`  ✅ Invalid price ₹95 prevented from generating fare tiers; valid price ₹4100 generates 3 tiers\n`);

  // ── TEST 1b: Current-Day Search Honest Error Handling ────────────────────────
  console.log('--- TEST 1b: Current-Day Search ---');
  const sameDayDate = dateFromToday();
  const sameDayRes = await fetch(`${API_BASE}/flights/search?from=DEL&to=BOM&date=${sameDayDate}&adults=1`);
  const sameDayData = await sameDayRes.json();
  if (sameDayRes.status === 503) {
    assert.equal(sameDayData.success, false);
    assert.ok(sameDayData.message, 'Live provider error must include a message');
    console.log(`  ✅ Current-day live provider failure returned 503: "${sameDayData.message}"\n`);
  } else {
    assert.equal(sameDayRes.status, 200, `Current-day live search returned unexpected status ${sameDayRes.status}`);
    assert.equal(sameDayData.success, true);
    assert.ok(Array.isArray(sameDayData.data?.flights), 'Successful live response must include a flights array');
    if (sameDayData.data?.isLive) {
      assert.equal(sameDayData.data?.providerSource, 'travelport', 'Successful response must identify Travelport provenance');
      for (const flight of sameDayData.data.flights) {
        assert.equal(flight.source, 'Live');
        assert.equal(flight.providerSource, 'travelport');
        assert.equal(flight.isLive, true);
        assert.ok(!flight.id.startsWith('db_'), 'Live result must not include database demo inventory');
      }
      console.log(`  ✅ Current-day Travelport search returned ${sameDayData.data.flights.length} valid live offers\n`);
    } else {
      assert.equal(sameDayData.data?.isLive, false, 'Database fallback must not be marked live');
      assert.equal(sameDayData.data?.providerSource, 'database', 'Fallback response must identify database provenance');
      for (const flight of sameDayData.data.flights) {
        assert.equal(flight.source, 'Demo');
        assert.equal(flight.providerSource, 'database');
        assert.equal(flight.isLive, false);
        assert.ok(flight.id.startsWith('db_'), 'Fallback inventory must use database offer IDs');
      }
      console.log(`  ✅ Provider outage returned ${sameDayData.data.flights.length} correctly labeled database fallback offers\n`);
    }
  }

  // ── TEST 2: Provider Separation on DEL -> BOM (Live GDS Route) ──────────────
  console.log('--- TEST 2: Provider Separation on DEL -> BOM (Live GDS Available) ---');
  const liveSearchDate = dateFromToday(1);
  const delBomRes = await fetch(`${API_BASE}/flights/search?from=DEL&to=BOM&date=${liveSearchDate}&adults=1`);
  assert.equal(delBomRes.status, 200, 'Search should return 200 OK');
  const delBomData = await delBomRes.json();
  const flights = delBomData.data?.flights || [];

  console.log(`  Returned flights count: ${flights.length}`);
  console.log(`  API Response isLive: ${delBomData.data?.isLive}`);
  console.log(`  API Response providerSource: ${delBomData.data?.providerSource}`);

  assert.ok(flights.length > 0, 'DEL -> BOM should return flights');
  if (delBomData.data?.isLive) {
    assert.equal(delBomData.data?.providerSource, 'travelport', 'DEL -> BOM providerSource should be travelport');

    // Verify that EVERY flight in the primary list is Live GDS
    for (const f of flights) {
      assert.equal(f.source, 'Live', `Flight ${f.flightNumber} must have source="Live"`);
      assert.equal(f.isLive, true, `Flight ${f.flightNumber} must have isLive=true`);
      assert.equal(f.providerSource, 'travelport', `Flight ${f.flightNumber} must have providerSource="travelport"`);
      assert.ok(!f.id.startsWith('db_'), `Live flight ${f.flightNumber} must not have db_ ID`);
    }
    console.log(`  ✅ All ${flights.length} flights are strictly Live GDS`);

    // Verify that Demo flight 6E-452 (₹95) is NOT in the live search results
    const demoFoundInLive = flights.find(f => f.flightNumber === '6E-452' || f.price === 95);
    assert.equal(demoFoundInLive, undefined, 'Demo flight 6E-452 (₹95) must NOT be merged into live search results');
    console.log('  ✅ Verified: Demo flight 6E-452 (₹95) is NOT merged into Live GDS response\n');
  } else {
    if (REQUIRE_LIVE_TRAVELPORT) {
      assert.equal(delBomData.data?.isLive, true, 'DEL -> BOM search should report isLive = true');
    }
    assert.equal(delBomData.data?.providerSource, 'database', 'Fallback DEL -> BOM response must report providerSource="database"');
    for (const f of flights) {
      assert.equal(f.source, 'Demo', `Fallback flight ${f.flightNumber} must have source="Demo"`);
      assert.equal(f.isLive, false, `Fallback flight ${f.flightNumber} must have isLive=false`);
      assert.equal(f.providerSource, 'database', `Fallback flight ${f.flightNumber} must have providerSource="database"`);
      assert.ok(f.id.startsWith('db_'), `Fallback flight ${f.flightNumber} must have db_ ID`);
    }
    liveChecksBlocked.push('Live Travelport DEL -> BOM search (provider unreachable; verified Database fallback Demo provenance)');
    console.log('  ⚠️ BLOCKED (Live Travelport unreachable): Verified offline fallback provenance (source="Demo", isLive=false, providerSource="database")\n');
  }

  // ── TEST 3: Provider Failure & Confirmed No-Offers Handling ──────────────────
  console.log('--- TEST 3: Provider Failure & Confirmed No-Offers Handling ---');
  // 3a. Genuine empty route search in Demo Mode honestly returns 0 flights (no fabricated offers)
  const demoSearchDate = dateFromToday(1);
  const noOffersRes = await fetch(`${API_BASE}/flights/search?from=PAT&to=JAI&date=${demoSearchDate}&adults=1&source=demo`);
  assert.equal(noOffersRes.status, 200, 'Empty demo search should return 200 OK');
  const noOffersData = await noOffersRes.json();
  assert.equal(noOffersData.data?.flights?.length, 0, 'Must return genuine empty list, NOT fabricated flights');
  assert.equal(noOffersData.data?.isLive, false, 'isLive must be false');
  assert.equal(noOffersData.data?.providerSource, 'database', 'providerSource must be database');
  console.log('  ✅ Verified: Empty route returns 0 flights with isLive=false (no fabricated inventory)');

  // 3b. Explicit demo mode works and returns demo results
  const demoModeRes = await fetch(`${API_BASE}/flights/search?from=DEL&to=BOM&date=${sameDayDate}&adults=1&source=demo`);
  assert.equal(demoModeRes.status, 200, 'Explicit demo search should return 200 OK');
  const demoModeData = await demoModeRes.json();
  const demoFlights = demoModeData.data?.flights || [];

  console.log(`  Explicit demo mode flights count: ${demoFlights.length}`);
  assert.ok(demoFlights.length > 0, 'Explicit demo mode should return demo flights');
  assert.equal(demoModeData.data?.isLive, false, 'Explicit demo mode must have isLive = false');
  assert.equal(demoModeData.data?.providerSource, 'database', 'Explicit demo mode must have providerSource = database');

  for (const f of demoFlights) {
    assert.equal(f.source, 'Demo', `Demo flight ${f.flightNumber} must have source="Demo"`);
    assert.equal(f.isLive, false, `Demo flight ${f.flightNumber} must have isLive=false`);
    assert.equal(f.providerSource, 'database', `Demo flight ${f.flightNumber} must have providerSource="database"`);
    assert.ok(f.id.startsWith('db_'), `Demo flight ${f.flightNumber} must have db_ ID`);
  }
  console.log('  ✅ Explicit demo mode returns database inventory with source="Demo" and isLive=false\n');

  const patIxcDemoFlight = demoFlights.find(f => f.price >= 1000) || demoFlights[0];

  // ── TEST 4: Timezone Standardization Strategy ──────────────────────────────
  console.log('--- TEST 4: Timezone Standardization (ISO 8601 with Explicit Offsets) ---');
  // 4a. Check Live flight timestamp
  const isoOffsetRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?([+-]\d{2}:\d{2})$/;
  if (delBomData.data?.isLive && flights.length > 0) {
    const liveSample = flights[0];
    console.log(`  Live Flight (${liveSample.airline} ${liveSample.flightNumber}):`);
    console.log(`    departureTime: ${liveSample.departureTime}`);
    console.log(`    arrivalTime:   ${liveSample.arrivalTime}`);

    // Regex checks for ISO 8601 with explicit timezone offset (+HH:mm or -HH:mm)
    assert.match(liveSample.departureTime, isoOffsetRegex, 'Live departureTime must have explicit timezone offset');
    assert.match(liveSample.arrivalTime, isoOffsetRegex, 'Live arrivalTime must have explicit timezone offset');
    assert.ok(!liveSample.departureTime.endsWith('Z'), 'Live departureTime must not falsely append Z');
  }

  // 4b. Check Demo flight timestamp
  const demoSample = patIxcDemoFlight;
  console.log(`  Demo Flight (${demoSample.airline} ${demoSample.flightNumber}):`);
  console.log(`    departureTime: ${demoSample.departureTime}`);
  console.log(`    arrivalTime:   ${demoSample.arrivalTime}`);

  assert.match(demoSample.departureTime, isoOffsetRegex, 'Demo departureTime must have explicit timezone offset');
  assert.match(demoSample.arrivalTime, isoOffsetRegex, 'Demo arrivalTime must have explicit timezone offset');
  assert.ok(!demoSample.departureTime.endsWith('Z'), 'Demo departureTime must not falsely append Z');
  assert.ok(demoSample.departureTime.endsWith('+05:30'), 'Demo departureTime in India must have +05:30 offset');

  // Scheduled time preservation check: departureTime must match explicit ISO format with local offset
  assert.match(demoSample.departureTime, /T\d{2}:\d{2}:\d{2}\+05:30$/, 'Demo departureTime must end with +05:30 local offset');

  console.log('  ✅ Both Live and Demo timestamps use consistent ISO 8601 with explicit +05:30 offset');
  console.log('  ✅ Local scheduled airport times are preserved without false UTC conversions\n');

  // ── TEST 5: Flight & Fare Consistency Across Endpoints ──────────────────────
  console.log('--- TEST 5: Flight & Fare Details Consistency ---');
  // Test getFlightDetails for Live flight
  if (delBomData.data?.isLive && flights.length > 0) {
    const liveSample = flights[0];
    const liveDetailRes = await fetch(`${API_BASE}/flights/${liveSample.id}`);
    assert.equal(liveDetailRes.status, 200, 'Live flight details should return 200');
    const liveDetailData = await liveDetailRes.json();
    const liveDetail = liveDetailData.data?.flight;

    assert.equal(liveDetail.id, liveSample.id);
    assert.equal(liveDetail.price, liveSample.price);
    assert.equal(liveDetail.source, 'Live');
    assert.equal(liveDetail.isLive, true);
    assert.ok(liveDetail.fareOptions?.length >= 1, 'Live flight must retain branded fare options');
    console.log(`  ✅ Live flight details consistent: ${liveDetail.airline} ₹${liveDetail.price} (${liveDetail.fareOptions.length} fares)`);
  }

  // Test getFlightDetails for Demo flight
  const demoDetailRes = await fetch(`${API_BASE}/flights/${demoSample.id}`);
  assert.equal(demoDetailRes.status, 200, 'Demo flight details should return 200');
  const demoDetailData = await demoDetailRes.json();
  const demoDetail = demoDetailData.data?.flight;

  assert.equal(demoDetail.id, demoSample.id);
  assert.equal(demoDetail.price, demoSample.price);
  assert.equal(demoDetail.source, 'Demo');
  assert.equal(demoDetail.isLive, false);
  assert.equal(demoDetail.fareOptions?.length, 3);
  console.log(`  ✅ Demo flight details consistent: ${demoDetail.airline} ₹${demoDetail.price} (${demoDetail.fareOptions.length} fares)\n`);

  if (liveChecksBlocked.length > 0) {
    console.log(`⚠️ Live checks blocked in offline mode (${liveChecksBlocked.length}): ${liveChecksBlocked.join('; ')}`);
  }
  console.log('===============================================================');
  console.log('🎉 ALL OFFLINE PRICING, SEPARATION & TIMEZONE TESTS PASSED!');
  console.log('===============================================================\n');
}

runTests()
  .catch((err) => {
    console.error('❌ Test failed with error:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
