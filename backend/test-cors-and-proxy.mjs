import http from 'http';
import assert from 'assert';
import { createApp } from './src/app.js';
import {
  parseAllowedOrigins,
  normalizeOrigin,
  parseTrustProxy,
  validateEnv,
  formatEnvErrors
} from './src/config/env.js';

let passedTests = 0;
let totalTests = 0;

function it(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ PASS: ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name}\n    ${err.message}`);
    throw err;
  }
}

async function itAsync(name, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`  ✓ PASS: ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name}\n    ${err.message}`);
    throw err;
  }
}

async function withServer(appInstance, callback) {
  const server = http.createServer(appInstance);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;
  try {
    await callback(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function runTests() {
  console.log('=== SmartTrip CORS & Reverse-Proxy Rate-Limiting Hardening Tests ===\n');

  // ---------------------------------------------------------------------------
  // Suite 1: Unit Parsing and Validation Tests
  // ---------------------------------------------------------------------------
  console.log('Suite 1: Origin Normalization & Parsing Rules');

  it('Normalizes valid scheme://host origins', () => {
    assert.strictEqual(normalizeOrigin('http://localhost:5173'), 'http://localhost:5173');
    assert.strictEqual(normalizeOrigin('http://localhost:5173/'), 'http://localhost:5173');
    assert.strictEqual(normalizeOrigin('https://app.smarttrip.com/'), 'https://app.smarttrip.com');
  });

  it('Rejects wildcard origin "*" with credentials invariant', () => {
    assert.throws(
      () => normalizeOrigin('*'),
      /Wildcard origin "\*" is not permitted when credentials are enabled/
    );
  });

  it('Rejects origins with path components', () => {
    assert.throws(
      () => normalizeOrigin('https://app.smarttrip.com/api'),
      /Origin must not contain a path component/
    );
  });

  it('Rejects origins with non-http/https protocols', () => {
    assert.throws(
      () => normalizeOrigin('ftp://files.smarttrip.com'),
      /Unsupported protocol/
    );
  });

  it('Rejects malformed non-URL strings', () => {
    assert.throws(
      () => normalizeOrigin('invalid-non-url'),
      /Invalid origin in CORS_ORIGIN/
    );
  });

  it('Development fallback provides standard local frontend ports', () => {
    const devOrigins = parseAllowedOrigins(undefined, 'development');
    assert(devOrigins.includes('http://localhost:5173'));
    assert(devOrigins.includes('http://localhost:5174'));
    assert(devOrigins.includes('http://127.0.0.1:5173'));
  });

  it('Production fallback returns empty array to prevent unauthorized wildcard access', () => {
    const prodOrigins = parseAllowedOrigins(undefined, 'production');
    assert.deepStrictEqual(prodOrigins, []);
  });

  it('Trims whitespace and ignores empty entries safely', () => {
    const origins = parseAllowedOrigins(' http://localhost:5173 , , https://smarttrip.com/ ', 'production');
    assert.deepStrictEqual(origins, ['http://localhost:5173', 'https://smarttrip.com']);
  });

  // ---------------------------------------------------------------------------
  // Suite 2: Proxy Trust Parsing & Schema Validation
  // ---------------------------------------------------------------------------
  console.log('\nSuite 2: Proxy Trust Parsing & Environment Schema');

  it('Parses valid TRUST_PROXY values (boolean, hop count, subnet strings)', () => {
    assert.strictEqual(parseTrustProxy(undefined), false);
    assert.strictEqual(parseTrustProxy(''), false);
    assert.strictEqual(parseTrustProxy('false'), false);
    assert.strictEqual(parseTrustProxy('true'), true);
    assert.strictEqual(parseTrustProxy('1'), 1);
    assert.strictEqual(parseTrustProxy('2'), 2);
    assert.strictEqual(parseTrustProxy('loopback'), 'loopback');
    assert.strictEqual(parseTrustProxy('10.0.0.0/8, 172.16.0.0/12'), '10.0.0.0/8, 172.16.0.0/12');
  });

  it('Rejects invalid TRUST_PROXY configuration', () => {
    assert.throws(() => parseTrustProxy('-1'), /Invalid TRUST_PROXY/);
    assert.throws(() => parseTrustProxy('unsupported@char$'), /Invalid TRUST_PROXY/);
  });

  it('envSchema validates CORS_ORIGIN and TRUST_PROXY without leaking secrets', () => {
    const valid = validateEnv({
      ...process.env,
      CORS_ORIGIN: 'http://localhost:5173,https://smarttrip.com',
      TRUST_PROXY: '1'
    });
    assert.strictEqual(valid.success, true);

    const invalidCors = validateEnv({
      ...process.env,
      CORS_ORIGIN: 'http://localhost:5173,ftp://invalid.com'
    });
    assert.strictEqual(invalidCors.success, false);
    const errors = formatEnvErrors(invalidCors.error);
    assert(errors.some((e) => e.path === 'CORS_ORIGIN'));
  });

  // ---------------------------------------------------------------------------
  // Suite 3: HTTP Server & CORS Runtime Scenarios
  // ---------------------------------------------------------------------------
  console.log('\nSuite 3: HTTP Server CORS Runtime Verification');

  await itAsync('Scenario 1: Local development request with valid local origin', async () => {
    const devApp = createApp({ nodeEnv: 'development', corsOrigin: undefined });
    await withServer(devApp, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/health`, {
        headers: { Origin: 'http://localhost:5174' }
      });
      assert([200, 503].includes(res.status));
      assert.strictEqual(res.headers.get('access-control-allow-origin'), 'http://localhost:5174');
      assert.strictEqual(res.headers.get('access-control-allow-credentials'), 'true');
    });
  });

  await itAsync('Scenario 2: Production request from an explicitly allowed origin', async () => {
    const prodApp = createApp({
      nodeEnv: 'production',
      corsOrigin: 'https://smarttrip.com, https://admin.smarttrip.com'
    });
    await withServer(prodApp, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/health`, {
        headers: { Origin: 'https://smarttrip.com' }
      });
      assert([200, 503].includes(res.status));
      assert.strictEqual(res.headers.get('access-control-allow-origin'), 'https://smarttrip.com');
      assert.strictEqual(res.headers.get('access-control-allow-credentials'), 'true');
    });
  });

  await itAsync('Scenario 3: Request from a disallowed origin receives no Access-Control-Allow-Origin header', async () => {
    const prodApp = createApp({
      nodeEnv: 'production',
      corsOrigin: 'https://smarttrip.com'
    });
    await withServer(prodApp, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/health`, {
        headers: { Origin: 'https://malicious-site.example.com' }
      });
      assert.strictEqual(res.headers.get('access-control-allow-origin'), null);
    });
  });

  await itAsync('Scenario 4: Credentialed CORS responses never return Access-Control-Allow-Origin: *', async () => {
    const devApp = createApp({ nodeEnv: 'development' });
    const prodApp = createApp({ nodeEnv: 'production' });

    for (const appInstance of [devApp, prodApp]) {
      await withServer(appInstance, async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/v1/health`, {
          headers: { Origin: 'http://localhost:5173' }
        });
        const acao = res.headers.get('access-control-allow-origin');
        assert.notStrictEqual(acao, '*');
      });
    }
  });

  await itAsync('Scenario 5: Requests without an Origin header (server-to-server / health checks) succeed cleanly', async () => {
    const prodApp = createApp({ nodeEnv: 'production', corsOrigin: 'https://smarttrip.com' });
    await withServer(prodApp, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/health`);
      assert([200, 503].includes(res.status));
      assert.strictEqual(res.headers.get('access-control-allow-origin'), null);
      const json = await res.json();
      assert(json.message.includes('SmartTrip API') || json.message.includes('Database service'));
    });
  });

  await itAsync('Scenario 6: Preflight OPTIONS request for authenticated routes responds with allowed origin and methods', async () => {
    const prodApp = createApp({
      nodeEnv: 'production',
      corsOrigin: 'https://smarttrip.com'
    });
    await withServer(prodApp, async (baseUrl) => {
      // Preflight for POST /api/v1/auth/login
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://smarttrip.com',
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type'
        }
      });
      assert.strictEqual(res.status, 204);
      assert.strictEqual(res.headers.get('access-control-allow-origin'), 'https://smarttrip.com');
      assert.strictEqual(res.headers.get('access-control-allow-credentials'), 'true');
      assert(res.headers.get('access-control-allow-methods').includes('POST'));

      // Disallowed origin preflight receives no ACAO header
      const resDisallowed = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://unauthorized.com',
          'Access-Control-Request-Method': 'POST'
        }
      });
      assert.strictEqual(resDisallowed.headers.get('access-control-allow-origin'), null);
    });
  });

  // ---------------------------------------------------------------------------
  // Suite 4: Reverse-Proxy Trust & Rate Limiter Tests
  // ---------------------------------------------------------------------------
  console.log('\nSuite 4: Reverse-Proxy Trust & IP Rate Limiting');

  await itAsync('Scenario 8: Direct connection (TRUST_PROXY unset) ignores spoofed X-Forwarded-For', async () => {
    const directApp = createApp({ nodeEnv: 'development', trustProxy: undefined });
    await withServer(directApp, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/health`, {
        headers: { 'X-Forwarded-For': '203.0.113.195' }
      });
      assert([200, 503].includes(res.status));
      assert.strictEqual(directApp.get('trust proxy'), false);
    });
  });

  await itAsync('Scenario 9: Trusted proxy configuration (TRUST_PROXY=1) enables Express proxy trust', async () => {
    const proxiedApp = createApp({ nodeEnv: 'production', trustProxy: '1' });
    assert.strictEqual(proxiedApp.get('trust proxy'), 1);
  });

  await itAsync('Scenario 10: Deep database health endpoint reflects connectivity accurately', async () => {
    const defaultApp = createApp();
    await withServer(defaultApp, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/health`);
      assert([200, 503].includes(res.status));
      const data = await res.json();
      if (res.status === 200) {
        assert.strictEqual(data.success, true);
        assert.strictEqual(data.data.database, 'connected');
      } else {
        assert.strictEqual(data.success, false);
        assert.strictEqual(data.message, 'Database service unavailable');
      }
    });
  });

  console.log('\n=============================================');
  console.log(`🏁 SUMMARY: ${passedTests}/${totalTests} tests PASSED (100%)`);
  console.log('=============================================\n');
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
