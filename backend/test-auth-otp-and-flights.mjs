import assert from 'assert';
import { getLatestEmailFor } from './src/services/email.service.js';

const BASE_URL = process.env.SMARTTRIP_TEST_API_BASE_URL || 'http://localhost:5000/api/v1';
const dateFromToday = (daysAhead) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  return date.toISOString().slice(0, 10);
};

async function makeRequest(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  const setCookie = response.headers.get('set-cookie');

  return {
    status: response.status,
    headers: response.headers,
    data,
    setCookie,
  };
}

async function runTests() {
  console.log('🧪 Starting Auth, Email OTP, and Persistent Flight DB Verification Suite...\n');
  const timestamp = Date.now();
  const testEmail = `student.test.${timestamp}@example.com`;
  const disposableEmail = `fake.user.${timestamp}@mailinator.com`;
  const testPassword = 'Password123!';
  const testName = 'Student Demo User';
  const demoFlightDate = dateFromToday(3);
  const emptySearchDate = dateFromToday(365);

  let passedTests = 0;
  let totalTests = 0;

  function recordPass(testName) {
    passedTests++;
    totalTests++;
    console.log(`✅ [PASS] ${testName}`);
  }

  function recordFail(testName, err) {
    totalTests++;
    console.error(`❌ [FAIL] ${testName}:`, err.message);
  }

  // --- TEST 1: Disposable email domain blocking ---
  try {
    const res = await makeRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Disposable User',
        email: disposableEmail,
        password: testPassword,
      },
    });
    assert.strictEqual(res.status, 400, `Expected 400 for disposable email, got ${res.status}`);
    assert.match(res.data.message, /disposable/i, 'Expected disposable email error message');
    recordPass('Disposable email domains are blocked during registration');
  } catch (err) {
    recordFail('Disposable email domains are blocked during registration', err);
  }

  // --- TEST 2: Registration creates unverified user and sends email OTP ---
  try {
    const res = await makeRequest('/auth/register', {
      method: 'POST',
      body: {
        name: testName,
        email: testEmail,
        password: testPassword,
      },
    });
    assert.strictEqual(res.status, 201, `Expected 201 Created, got ${res.status}`);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.requiresVerification, true);
    assert.strictEqual(res.setCookie, null, 'Registration must not issue an authenticated session cookie');

    // Verify email was delivered through email service
    let deliveredEmail = null;
    for (let i = 0; i < 20; i++) {
      deliveredEmail = getLatestEmailFor(testEmail);
      if (deliveredEmail) break;
      await new Promise(r => setTimeout(r, 100));
    }
    assert.ok(deliveredEmail, 'Email must have been delivered by email service');
    assert.match(deliveredEmail.subject, /registration code/i);
    assert.match(deliveredEmail.text, /\b\d{6}\b/);
    recordPass('Registration generates email OTP and does NOT issue authenticated session');
  } catch (err) {
    recordFail('Registration generates email OTP and does NOT issue authenticated session', err);
  }

  // Extract the registration OTP delivered to testEmail
  const regEmail = getLatestEmailFor(testEmail);
  const otpMatch = regEmail?.text?.match(/\b(\d{6})\b/);
  const regOtp = otpMatch ? otpMatch[1] : null;

  // --- TEST 3: Login before email verification is rejected ---
  try {
    const res = await makeRequest('/auth/login', {
      method: 'POST',
      body: {
        email: testEmail,
        password: testPassword,
      },
    });
    assert.strictEqual(res.status, 403, `Expected 403 Forbidden for unverified email, got ${res.status}`);
    assert.match(res.data.message, /not verified/i);
    recordPass('Unverified accounts cannot login');
  } catch (err) {
    recordFail('Unverified accounts cannot login', err);
  }

  // --- TEST 4: Wrong registration OTP is rejected ---
  try {
    const res = await makeRequest('/auth/otp/verify', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: '000000',
        purpose: 'REGISTRATION',
      },
    });
    assert.strictEqual(res.status, 400, `Expected 400 for wrong OTP, got ${res.status}`);
    assert.match(res.data.message, /invalid/i);
    recordPass('Incorrect registration OTP is safely rejected');
  } catch (err) {
    recordFail('Incorrect registration OTP is safely rejected', err);
  }

  // --- TEST 5: Correct registration OTP verifies account and issues session ---
  let authCookie = null;
  try {
    assert.ok(regOtp, 'Missing registration OTP from delivered email');
    const res = await makeRequest('/auth/otp/verify', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: regOtp,
        purpose: 'REGISTRATION',
      },
    });
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);
    assert.strictEqual(res.data.data.user.isEmailVerified, true);
    assert.ok(res.setCookie, 'Registration verification must issue HTTP-only JWT cookie');
    authCookie = res.setCookie.split(';')[0];
    recordPass('Correct registration OTP activates account and establishes session');
  } catch (err) {
    recordFail('Correct registration OTP activates account and establishes session', err);
  }

  // --- TEST 6: Single-use OTP: Reused registration OTP is rejected ---
  try {
    const res = await makeRequest('/auth/otp/verify', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: regOtp,
        purpose: 'REGISTRATION',
      },
    });
    assert.strictEqual(res.status, 400, `Expected 400 for consumed OTP, got ${res.status}`);
    recordPass('Reusing an already-consumed OTP fails (single-use semantics enforced)');
  } catch (err) {
    recordFail('Reusing an already-consumed OTP fails (single-use semantics enforced)', err);
  }

  // --- TEST 7: Duplicate registration for verified email is rejected ---
  try {
    const res = await makeRequest('/auth/register', {
      method: 'POST',
      body: {
        name: testName,
        email: testEmail,
        password: testPassword,
      },
    });
    assert.strictEqual(res.status, 409, `Expected 409 Conflict, got ${res.status}`);
    recordPass('Duplicate registration of existing active account is rejected with 409');
  } catch (err) {
    recordFail('Duplicate registration of existing active account is rejected with 409', err);
  }

  // --- TEST 8: Password login requires email OTP challenge (does NOT issue JWT) ---
  try {
    const res = await makeRequest('/auth/login', {
      method: 'POST',
      body: {
        email: testEmail,
        password: testPassword,
      },
    });
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);
    assert.strictEqual(res.data.data.requiresOtp, true, 'Login response must indicate OTP challenge');
    assert.strictEqual(res.setCookie, null, 'Password login must NOT issue JWT cookie before OTP challenge');

    let loginEmail = null;
    for (let i = 0; i < 20; i++) {
      loginEmail = getLatestEmailFor(testEmail);
      if (loginEmail) break;
      await new Promise(r => setTimeout(r, 100));
    }
    assert.ok(loginEmail, 'Login OTP email must have been dispatched');
    assert.match(loginEmail.subject, /login code/i);
    recordPass('Password login dispatches email OTP challenge without issuing JWT session');
  } catch (err) {
    recordFail('Password login dispatches email OTP challenge without issuing JWT session', err);
  }

  // Extract login OTP
  const loginEmailObj = getLatestEmailFor(testEmail);
  const loginOtpMatch = loginEmailObj?.text?.match(/\b(\d{6})\b/);
  const loginOtp = loginOtpMatch ? loginOtpMatch[1] : null;

  // --- TEST 9: Rapid OTP resend within 60s enforces cooldown ---
  try {
    const res = await makeRequest('/auth/otp/request', {
      method: 'POST',
      body: {
        identifier: testEmail,
        purpose: 'LOGIN',
      },
    });
    assert.strictEqual(res.status, 429, `Expected 429 Too Many Requests, got ${res.status}`);
    assert.match(res.data.message, /wait/i);
    recordPass('Rapid OTP request enforces 60-second cooldown (429 Rate Limit)');
  } catch (err) {
    recordFail('Rapid OTP request enforces 60-second cooldown (429 Rate Limit)', err);
  }

  // --- TEST 10: Correct login OTP verification issues authenticated session ---
  try {
    assert.ok(loginOtp, 'Missing login OTP from delivered email');
    const res = await makeRequest('/auth/otp/verify', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: loginOtp,
        purpose: 'LOGIN',
      },
    });
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);
    assert.ok(res.setCookie, 'Login OTP verification must issue JWT cookie');
    assert.strictEqual(res.data.data.user.email, testEmail);
    recordPass('Submitting correct login OTP authenticates user and issues session cookie');
  } catch (err) {
    recordFail('Submitting correct login OTP authenticates user and issues session cookie', err);
  }

  // --- TEST 11: Google OAuth endpoint handles invalid tokens safely ---
  try {
    const res = await makeRequest('/auth/google', {
      method: 'POST',
      body: {
        token: 'invalid_dummy_google_jwt_token',
      },
    });
    assert.ok(res.status === 401 || res.status === 501, `Expected 401 or 501, got ${res.status}`);
    recordPass('Google OAuth validation rejects invalid token safely');
  } catch (err) {
    recordFail('Google OAuth validation rejects invalid token safely', err);
  }

  // --- TEST 12: Persistent Flight DB Search (DEL to BOM) ---
  try {
    const res = await makeRequest(`/flights/search?from=DEL&to=BOM&date=${demoFlightDate}&source=demo`);
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.data.flights), 'Expected flights array');
    assert.ok(res.data.data.flights.length > 0, `Expected flights for DEL-BOM, got ${res.data.data.flights.length}`);

    const sample = res.data.data.flights[0];
    assert.strictEqual(sample.departureAirport, 'DEL');
    assert.strictEqual(sample.arrivalAirport, 'BOM');
    assert.ok(sample.price > 0, 'Price must be positive');
    assert.ok(sample.airline, 'Airline must be populated');
    assert.ok(Array.isArray(sample.fareOptions) && sample.fareOptions.length > 0, 'Fare options must be populated');
    recordPass(`Persistent flight DB search returns ${res.data.data.flights.length} flights for DEL ↔ BOM`);
  } catch (err) {
    recordFail('Persistent flight DB search returns flights for DEL ↔ BOM', err);
  }

  // --- TEST 13: Deterministic Price Sorting ---
  try {
    const res = await makeRequest(`/flights/search?from=DEL&to=BOM&date=${demoFlightDate}&source=demo&sortBy=price&sortOrder=asc`);
    assert.strictEqual(res.status, 200);
    const flights = res.data.data.flights;
    assert.ok(flights.length >= 2, 'Need at least 2 flights to test sorting');
    for (let i = 1; i < flights.length; i++) {
      assert.ok(flights[i].price >= flights[i - 1].price, `Flight ${i} price (${flights[i].price}) should be >= flight ${i-1} (${flights[i-1].price})`);
    }
    recordPass('Flight search price sorting (ascending) is deterministic');
  } catch (err) {
    recordFail('Flight search price sorting (ascending) is deterministic', err);
  }

  // --- TEST 14: Route/Date with no results returns distinct clean empty response ---
  try {
    const res = await makeRequest(`/flights/search?from=DEL&to=BOM&date=${emptySearchDate}&source=demo`);
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.data.flights.length, 0, 'Expected 0 flights for far-future unseeded date');
    recordPass('Empty search date returns clean 200 response with 0 flights');
  } catch (err) {
    recordFail('Empty search date returns clean 200 response with 0 flights', err);
  }

  // --- TEST 15: Invalid search criteria returns 400 Bad Request ---
  try {
    const res = await makeRequest('/flights/search?from=INVALID_CODE_123&to=BOM&date=invalid-date');
    assert.strictEqual(res.status, 400, `Expected 400 Bad Request, got ${res.status}`);
    recordPass('Malformed flight search criteria returns 400 Bad Request');
  } catch (err) {
    recordFail('Malformed flight search criteria returns 400 Bad Request', err);
  }

  console.log(`\n============================================================`);
  console.log(`🏁 Suite Finished: ${passedTests}/${totalTests} tests passed.`);
  console.log(`============================================================\n`);

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
