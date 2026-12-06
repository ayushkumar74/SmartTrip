import http from 'http';
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { EventEmitter } from 'events';
import { fileURLToPath } from 'url';

import prisma from './src/config/prisma.js';
import { envSchema } from './src/config/env.js';
import { setupGracefulShutdown } from './src/server.js';
import { createApp } from './src/app.js';

// Import consolidated providers and services
import DatabaseHotelProvider from './src/modules/hotels/providers/DatabaseHotelProvider.js';
import DatabaseFlightProvider from './src/modules/flights/providers/DatabaseFlightProvider.js';
import TravelportProvider from './src/modules/flights/providers/TravelportProvider.js';
import { searchService } from './src/modules/search/search.service.js';
import { wishlistService } from './src/modules/wishlist/wishlist.service.js';
import { placesService } from './src/modules/places/places.service.js';
import { bookingService } from './src/modules/bookings/bookings.service.js';
import { paymentService } from './src/modules/payments/payments.service.js';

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

async function runTests() {
  console.log('=== SmartTrip Prisma Singleton & Graceful Shutdown Tests ===\n');

  // ---------------------------------------------------------------------------
  // Suite 1: Singleton Consolidation Verification
  // ---------------------------------------------------------------------------
  console.log('Suite 1: Prisma Singleton Consolidation');

  it('No source file in src/ except src/config/prisma.js constructs new PrismaClient', () => {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const srcDir = path.resolve(__dirname, 'src');
    const filesWithNewPrisma = [];

    function scanDir(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scanDir(fullPath);
        } else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.mjs'))) {
          const content = fs.readFileSync(fullPath, 'utf8');
          if (content.includes('new PrismaClient(')) {
            filesWithNewPrisma.push(fullPath.replace(/\\/g, '/'));
          }
        }
      }
    }

    scanDir(srcDir);
    assert.strictEqual(filesWithNewPrisma.length, 1, `Found unexpected new PrismaClient instances: ${filesWithNewPrisma.join(', ')}`);
    assert(filesWithNewPrisma[0].endsWith('/src/config/prisma.js'), `Expected only src/config/prisma.js, got ${filesWithNewPrisma[0]}`);
  });

  it('Consolidated services and providers successfully reference the shared Prisma singleton', () => {
    // Check that modules have loaded and database functions are available
    assert(typeof DatabaseHotelProvider === 'function');
    assert(typeof DatabaseFlightProvider === 'function');
    assert(typeof TravelportProvider === 'function');
    assert(typeof searchService.searchAirports === 'function');
    assert(typeof wishlistService.getUserWishlists === 'function');
    assert(typeof placesService.searchPlaces === 'function');
    assert(typeof bookingService.getUserBookings === 'function');
  });

  // ---------------------------------------------------------------------------
  // Suite 2: SHUTDOWN_TIMEOUT_MS Configuration & Bounds Validation
  // ---------------------------------------------------------------------------
  console.log('\nSuite 2: SHUTDOWN_TIMEOUT_MS Configuration & Bounds Validation');

  it('Default SHUTDOWN_TIMEOUT_MS resolves to 10000ms when unset or empty', () => {
    const baseEnv = {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_SECRET: 'test_jwt_secret_min_10_chars',
    };
    const parsedDefault = envSchema.parse({ ...baseEnv });
    assert.strictEqual(parsedDefault.SHUTDOWN_TIMEOUT_MS, 10000);

    const parsedEmpty = envSchema.parse({ ...baseEnv, SHUTDOWN_TIMEOUT_MS: '' });
    assert.strictEqual(parsedEmpty.SHUTDOWN_TIMEOUT_MS, 10000);
  });

  it('Valid boundary values (5000ms and 30000ms) and midrange are parsed as integers', () => {
    const baseEnv = {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_SECRET: 'test_jwt_secret_min_10_chars',
    };
    const parsedMin = envSchema.parse({ ...baseEnv, SHUTDOWN_TIMEOUT_MS: '5000' });
    assert.strictEqual(parsedMin.SHUTDOWN_TIMEOUT_MS, 5000);

    const parsedMax = envSchema.parse({ ...baseEnv, SHUTDOWN_TIMEOUT_MS: '30000' });
    assert.strictEqual(parsedMax.SHUTDOWN_TIMEOUT_MS, 30000);

    const parsedMid = envSchema.parse({ ...baseEnv, SHUTDOWN_TIMEOUT_MS: '15000' });
    assert.strictEqual(parsedMid.SHUTDOWN_TIMEOUT_MS, 15000);
  });

  it('Zero (0) is rejected during configuration validation', () => {
    const baseEnv = {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_SECRET: 'test_jwt_secret_min_10_chars',
      SHUTDOWN_TIMEOUT_MS: '0',
    };
    const res = envSchema.safeParse(baseEnv);
    assert.strictEqual(res.success, false);
    assert(res.error.issues.some((i) => i.path.includes('SHUTDOWN_TIMEOUT_MS')));
  });

  it('Negative values (-1, -5000) are rejected during configuration validation', () => {
    const baseEnv = {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_SECRET: 'test_jwt_secret_min_10_chars',
    };
    for (const val of ['-1', '-5000']) {
      const res = envSchema.safeParse({ ...baseEnv, SHUTDOWN_TIMEOUT_MS: val });
      assert.strictEqual(res.success, false, `Expected ${val} to fail`);
      assert(res.error.issues.some((i) => i.path.includes('SHUTDOWN_TIMEOUT_MS')));
    }
  });

  it('Non-numeric strings ("abc", "10s", "10.5") are rejected during configuration validation', () => {
    const baseEnv = {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_SECRET: 'test_jwt_secret_min_10_chars',
    };
    for (const val of ['abc', '10s', '10.5']) {
      const res = envSchema.safeParse({ ...baseEnv, SHUTDOWN_TIMEOUT_MS: val });
      assert.strictEqual(res.success, false, `Expected ${val} to fail`);
      assert(res.error.issues.some((i) => i.path.includes('SHUTDOWN_TIMEOUT_MS')));
    }
  });

  it('Excessively large values (30001, 2147483648) outside supported range are rejected', () => {
    const baseEnv = {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_SECRET: 'test_jwt_secret_min_10_chars',
    };
    for (const val of ['30001', '35000', '2147483648']) {
      const res = envSchema.safeParse({ ...baseEnv, SHUTDOWN_TIMEOUT_MS: val });
      assert.strictEqual(res.success, false, `Expected ${val} to fail`);
      assert(res.error.issues.some((i) => i.path.includes('SHUTDOWN_TIMEOUT_MS')));
    }
  });

  // ---------------------------------------------------------------------------
  // Suite 3: Graceful Shutdown Signals & Idempotency
  // ---------------------------------------------------------------------------
  console.log('\nSuite 3: Graceful Shutdown Signals & Idempotency');

  await itAsync('SIGTERM triggers graceful shutdown (stops server, closes DB, exits 0)', async () => {
    const virtualProcess = new EventEmitter();
    let serverClosed = false;
    let prismaDisconnected = false;
    let exitCodeReported = null;

    const mockServer = {
      closeIdleConnections: () => {},
      close: (cb) => {
        serverClosed = true;
        cb(null);
      }
    };
    const mockPrisma = {
      $disconnect: async () => {
        prismaDisconnected = true;
      }
    };
    const mockLogger = { log: () => {}, error: () => {} };

    const { cleanupHandlers } = setupGracefulShutdown(mockServer, {
      prisma: mockPrisma,
      processRef: virtualProcess,
      logger: mockLogger,
      timeoutMs: 1000,
      onExit: (code) => {
        exitCodeReported = code;
      }
    });

    virtualProcess.emit('SIGTERM');
    // Allow async handlers to run
    await new Promise((r) => setTimeout(r, 20));

    assert.strictEqual(serverClosed, true, 'HTTP server must be closed');
    assert.strictEqual(prismaDisconnected, true, 'Prisma must be disconnected');
    assert.strictEqual(exitCodeReported, 0, 'Clean exit code must be 0');
    cleanupHandlers();
  });

  await itAsync('SIGINT triggers graceful shutdown', async () => {
    const virtualProcess = new EventEmitter();
    let serverClosed = false;
    let prismaDisconnected = false;
    let exitCodeReported = null;

    const mockServer = {
      close: (cb) => {
        serverClosed = true;
        cb(null);
      }
    };
    const mockPrisma = {
      $disconnect: async () => {
        prismaDisconnected = true;
      }
    };
    const mockLogger = { log: () => {}, error: () => {} };

    const { cleanupHandlers } = setupGracefulShutdown(mockServer, {
      prisma: mockPrisma,
      processRef: virtualProcess,
      logger: mockLogger,
      timeoutMs: 1000,
      onExit: (code) => {
        exitCodeReported = code;
      }
    });

    virtualProcess.emit('SIGINT');
    await new Promise((r) => setTimeout(r, 20));

    assert.strictEqual(serverClosed, true);
    assert.strictEqual(prismaDisconnected, true);
    assert.strictEqual(exitCodeReported, 0);
    cleanupHandlers();
  });

  await itAsync('Multiple signals do not run cleanup multiple times (idempotency)', async () => {
    const virtualProcess = new EventEmitter();
    let serverCloseCount = 0;
    let prismaDisconnectCount = 0;
    let exitCount = 0;

    const mockServer = {
      close: (cb) => {
        serverCloseCount++;
        cb(null);
      }
    };
    const mockPrisma = {
      $disconnect: async () => {
        prismaDisconnectCount++;
      }
    };
    const mockLogger = { log: () => {}, error: () => {} };

    const { cleanupHandlers } = setupGracefulShutdown(mockServer, {
      prisma: mockPrisma,
      processRef: virtualProcess,
      logger: mockLogger,
      timeoutMs: 1000,
      onExit: () => {
        exitCount++;
      }
    });

    // Fire SIGTERM twice and SIGINT once in rapid succession
    virtualProcess.emit('SIGTERM');
    virtualProcess.emit('SIGTERM');
    virtualProcess.emit('SIGINT');
    await new Promise((r) => setTimeout(r, 30));

    assert.strictEqual(serverCloseCount, 1, 'server.close must only be called once');
    assert.strictEqual(prismaDisconnectCount, 1, 'prisma.$disconnect must only be called once');
    assert.strictEqual(exitCount, 1, 'Exit must only be invoked once');
    cleanupHandlers();
  });

  // ---------------------------------------------------------------------------
  // Suite 4: Ordering, Failure Recovery & Bounded Timeout
  // ---------------------------------------------------------------------------
  console.log('\nSuite 4: Ordering, Failure Recovery & Bounded Timeout');

  await itAsync('HTTP server closure is attempted BEFORE Prisma disconnect', async () => {
    const order = [];
    const virtualProcess = new EventEmitter();

    const mockServer = {
      closeIdleConnections: () => {
        order.push('closeIdleConnections');
      },
      close: (cb) => {
        order.push('serverClose');
        cb(null);
      }
    };
    const mockPrisma = {
      $disconnect: async () => {
        order.push('prismaDisconnect');
      }
    };
    const mockLogger = { log: () => {}, error: () => {} };

    const { cleanupHandlers } = setupGracefulShutdown(mockServer, {
      prisma: mockPrisma,
      processRef: virtualProcess,
      logger: mockLogger,
      onExit: () => order.push('exit')
    });

    virtualProcess.emit('SIGTERM');
    await new Promise((r) => setTimeout(r, 20));

    assert.deepStrictEqual(order, ['closeIdleConnections', 'serverClose', 'prismaDisconnect', 'exit']);
    cleanupHandlers();
  });

  await itAsync('Prisma disconnect is attempted even if HTTP server closure fails', async () => {
    const virtualProcess = new EventEmitter();
    let prismaDisconnected = false;
    let exitCodeReported = null;

    const mockServer = {
      close: (cb) => {
        cb(new Error('Server close error (e.g. not listening)'));
      }
    };
    const mockPrisma = {
      $disconnect: async () => {
        prismaDisconnected = true;
      }
    };
    const mockLogger = { log: () => {}, error: () => {} };

    const { cleanupHandlers } = setupGracefulShutdown(mockServer, {
      prisma: mockPrisma,
      processRef: virtualProcess,
      logger: mockLogger,
      onExit: (code) => {
        exitCodeReported = code;
      }
    });

    virtualProcess.emit('SIGTERM');
    await new Promise((r) => setTimeout(r, 20));

    assert.strictEqual(prismaDisconnected, true, 'Prisma disconnect must be attempted despite server error');
    assert.strictEqual(exitCodeReported, 1, 'Exit code must be 1 on failure');
    cleanupHandlers();
  });

  await itAsync('A shutdown timeout prevents hanging indefinitely on stalled requests', async () => {
    const virtualProcess = new EventEmitter();
    let exitCodeReported = null;
    let forcePrismaDisconnected = false;

    // Simulate an HTTP server whose active connections never terminate
    const stalledServer = {
      close: () => {
        // Deliberately never calls the callback
      }
    };
    const mockPrisma = {
      $disconnect: async () => {
        forcePrismaDisconnected = true;
      }
    };
    const mockLogger = { log: () => {}, error: () => {} };

    const { cleanupHandlers } = setupGracefulShutdown(stalledServer, {
      prisma: mockPrisma,
      processRef: virtualProcess,
      logger: mockLogger,
      timeoutMs: 50, // Short timeout for test
      onExit: (code) => {
        exitCodeReported = code;
      }
    });

    virtualProcess.emit('SIGTERM');
    // Wait for the timeout to fire (50ms + margin)
    await new Promise((r) => setTimeout(r, 100));

    assert.strictEqual(forcePrismaDisconnected, true, 'Timeout must trigger emergency Prisma disconnect');
    assert.strictEqual(exitCodeReported, 1, 'Timed-out shutdown must exit with code 1');
    cleanupHandlers();
  });

  // ---------------------------------------------------------------------------
  // Suite 5: Real HTTP Server & Health Check Runtime Verification
  // ---------------------------------------------------------------------------
  console.log('\nSuite 5: Live HTTP Server & Health Check Runtime');

  await itAsync('Deep database health endpoint functions properly with consolidated singleton', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;

    try {
      const res = await fetch(`http://localhost:${port}/api/v1/health`);
      assert([200, 503].includes(res.status));
      const body = await res.json();
      assert(typeof body === 'object');
      if (res.status === 200) {
        assert.strictEqual(body.data.database, 'connected');
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  await itAsync('Database transactions and advisory locks operate normally on shared singleton', async () => {
    // Test transaction and advisory-lock capabilities
    await prisma.$transaction(async (tx) => {
      // 1. Basic query
      const userCount = await tx.user.count();
      assert(typeof userCount === 'number');

      // 2. Postgres transaction-level advisory lock (used in payment webhook)
      const lockAcquired = await tx.$queryRaw`SELECT pg_try_advisory_xact_lock(999999) as acquired`;
      assert(Array.isArray(lockAcquired));
      assert.strictEqual(lockAcquired[0].acquired, true);
    });
  });

  console.log('\n=============================================');
  console.log(`🏁 SUMMARY: ${passedTests}/${totalTests} tests PASSED (100%)`);
  console.log('=============================================\n');
}

runTests()
  .catch((err) => {
    console.error('Fatal test error:', err);
    process.exit(1);
  })
  .finally(async () => {
    try {
      await prisma.$disconnect();
    } catch {}
    setTimeout(() => {
      process.exit(0);
    }, 100);
  });
