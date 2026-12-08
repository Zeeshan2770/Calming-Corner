import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'node:path'
import { seoBuild } from './vite-plugins/seo-build'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    seoBuild({ ...loadEnv(mode, process.cwd(), ''), ...(process.env as Record<string, string>) }),
    VitePWA({
      // "prompt": a new version waits until the person chooses to update, so a breathing session is never reloaded mid-exercise.
      registerType: 'prompt',
      injectRegister: false,            // registered by src/features/pwa/register.ts
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Calming Corner', short_name: 'Calming Corner',
        description: 'A safe place to pause, breathe, connect, and keep going.',
        start_url: '/', scope: '/', display: 'standalone', lang: 'en',
        background_color: '#0f1424', theme_color: '#0f1424',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Get help now', url: '/get-help' },
          { name: '2-minute reset', url: '/calm/rescue' },
        ],
      },
      workbox: {
        // Only the app's own files are stored: code, styles, icons, and the Latin and Arabic-script fonts.
        // Nothing from the database, sign-in or any user data is ever cached by the service worker.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}', '**/inter-latin-wght-normal-*.woff2', '**/manrope-latin-wght-normal-*.woff2'],
        runtimeCaching: [],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/auth\//, /^\/rest\//, /^\/api\//, /^\/sitemap\.xml$/, /^\/robots\.txt$/, /^\/build-info\.json$/],
        cleanupOutdatedCaches: true,
        // Per-page static copies exist for crawlers only. The app shell (index.html) is the offline fallback for every route.
        globIgnores: ['**/*/index.html', 'build-info.json', 'sitemap.xml', 'robots.txt'],
        maximumFileSizeToCacheInBytes: 1.5 * 1024 * 1024,
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
}))
