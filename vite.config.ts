/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };
const root = dirname(fileURLToPath(import.meta.url)); // the folder name is Arabic, so avoid the raw URL pathname

export default defineConfig({
  base: process.env.BASE_PATH ?? './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: {
    rollupOptions: {
      // index.html = landing page, app/index.html = the misbaha app
      input: { landing: resolve(root, 'index.html'), app: resolve(root, 'app/index.html') },
    },
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      // public/manifest.webmanifest is written by hand (start_url ./app/, stable id) and linked from each page.
      manifest: false,
      // Registered from src/registerSW.ts so app/ can point at the root worker.
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
        globIgnores: ['og-image.png'],
        // Landing page fonts come from Google Fonts; keep them for offline use after the first visit.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
});
