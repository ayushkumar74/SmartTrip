import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isProduction = mode === 'production' || command === 'build';

  // Read explicit process.env or loaded .env
  const rawApiUrl = (process.env.VITE_API_URL ?? env.VITE_API_URL ?? '').trim();

  // Validate production configuration at build time
  if (isProduction && rawApiUrl) {
    // Insecure absolute HTTP (not localhost) is prohibited in production
    if (/^http:\/\/(?!localhost|127\.0\.0\.1)/i.test(rawApiUrl)) {
      throw new Error(
        `[SmartTrip Build Error] Insecure HTTP URL configured for production VITE_API_URL: "${rawApiUrl}". ` +
        `Production APIs must use HTTPS or a relative path (e.g. "/api/v1").`
      );
    }
  }

  // Determine effective API URL for the bundle:
  // - In production: if absent or pointing to localhost, fallback safely to '/api/v1'
  // - In development: proxy '/api' to 127.0.0.1:5000 so localhost/tunnel browsers use relative '/api/v1'
  let effectiveApiUrl;
  if (!rawApiUrl || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(rawApiUrl)) {
    effectiveApiUrl = '/api/v1';
  } else {
    effectiveApiUrl = rawApiUrl;
  }

  return {
    plugins: [react(), tailwindcss()],
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify(effectiveApiUrl),
    },
    server: {
      host: '0.0.0.0',
      port: 5174,
      strictPort: true,
      allowedHosts: ['.trycloudflare.com', 'localhost', '127.0.0.1'],
      headers: {
        'Referrer-Policy': 'no-referrer-when-downgrade',
      },
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const norm = id.replace(/\\/g, '/');
            if (norm.includes('node_modules')) {
              if (norm.includes('lucide-react')) return 'vendor-lucide';
              if (norm.includes('react-router') || norm.includes('react-dom') || norm.includes('/react/')) return 'vendor-react';
              return 'vendor-deps';
            }
          }
        }
      }
    }
  };
});
