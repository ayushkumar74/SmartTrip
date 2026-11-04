import http from 'http';
import app from './app.js';
import { env } from './config/env.js';
import prisma from './config/prisma.js';

export const server = http.createServer(app);

const PORT = env.PORT || 5000;

/**
 * Attaches graceful shutdown handlers to an HTTP server and Prisma instance.
 * Returns shutdown controller for testing or manual invocation.
 */
export function setupGracefulShutdown(httpServer, options = {}) {
  const prismaClient = options.prisma ?? prisma;
  const rawTimeout = options.timeoutMs ?? env.SHUTDOWN_TIMEOUT_MS ?? 10000;
  const parsedTimeout = Number(rawTimeout);
  const timeoutMs = (!Number.isFinite(parsedTimeout) || parsedTimeout <= 0)
    ? 10000
    : parsedTimeout;
  const processRef = options.processRef ?? process;
  const logger = options.logger ?? console;
  const onExit = options.onExit;

  let isShuttingDown = false;

  const handleShutdown = async (signal) => {
    if (isShuttingDown) {
      logger.log(`⚠️ Shutdown already in progress. Ignoring duplicate signal: ${signal}`);
      return;
    }
    isShuttingDown = true;
    logger.log(`🛑 ${signal} received, starting graceful shutdown...`);

    let forceExitTimer = null;
    let didTimeout = false;

    // Bounded grace period timer to force-exit if requests or cleanup hang
    if (timeoutMs > 0) {
      forceExitTimer = setTimeout(async () => {
        didTimeout = true;
        logger.error(`⏰ Graceful shutdown timed out after ${timeoutMs}ms. Forcing exit.`);
        try {
          await prismaClient.$disconnect();
        } catch (err) {
          logger.error('Error disconnecting Prisma during force exit:', err.message);
        }
        if (onExit) {
          onExit(1);
        } else {
          processRef.exit(1);
        }
      }, timeoutMs);

      if (typeof forceExitTimer.unref === 'function') {
        forceExitTimer.unref();
      }
    }

    let exitCode = 0;

    // 1. Stop accepting new HTTP requests and close idle keep-alive connections
    try {
      if (typeof httpServer.closeIdleConnections === 'function') {
        httpServer.closeIdleConnections();
      }
      await new Promise((resolve, reject) => {
        httpServer.close((err) => {
          if (err) return reject(err);
          resolve();
        });
      });
      logger.log('✅ HTTP server closed. In-flight requests completed.');
    } catch (err) {
      // If server was not running or failed to close, log and mark failure
      logger.error('⚠️ HTTP server closure error:', err.message);
      exitCode = 1;
    }

    // 2. Disconnect Prisma client (always attempted even if HTTP closure failed)
    try {
      await prismaClient.$disconnect();
      logger.log('✅ Database connection closed cleanly.');
    } catch (err) {
      logger.error('⚠️ Error disconnecting Prisma client:', err.message);
      exitCode = 1;
    }

    // 3. Clear timeout timer
    if (forceExitTimer) {
      clearTimeout(forceExitTimer);
    }

    // Only exit normally if the force-exit timer didn't already fire
    if (!didTimeout) {
      logger.log('🏁 Graceful shutdown complete.');
      if (onExit) {
        onExit(exitCode);
      } else {
        processRef.exit(exitCode);
      }
    }
  };

  const onSigterm = () => handleShutdown('SIGTERM');
  const onSigint = () => handleShutdown('SIGINT');

  processRef.on('SIGTERM', onSigterm);
  processRef.on('SIGINT', onSigint);

  return {
    handleShutdown,
    cleanupHandlers: () => {
      processRef.removeListener('SIGTERM', onSigterm);
      processRef.removeListener('SIGINT', onSigint);
    }
  };
}

// Clean up resources if server fails to start or encounters a fatal socket error
server.on('error', async (err) => {
  console.error('❌ Server startup/socket error:', err.message);
  try {
    await prisma.$disconnect();
  } catch (e) {
    // Ignore secondary disconnect errors during crash
  }
  process.exit(1);
});

import { fileURLToPath } from 'url';

const isMain = process.argv[1] && (
  process.argv[1] === fileURLToPath(import.meta.url) ||
  process.argv[1].endsWith('server.js')
);

// Register graceful shutdown handlers and start server only when executed directly
export let shutdownController = null;
if (isMain) {
  shutdownController = setupGracefulShutdown(server);

  if (!process.env.SKIP_SERVER_LISTEN) {
    server.listen(PORT, () => {
      console.log(`🚀 Server running in ${env.NODE_ENV} mode on port ${PORT}`);
    });
  }
}

export default server;
