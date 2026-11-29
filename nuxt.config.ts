// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  ssr: false,
  devtools: { enabled: false },
  modules: ['@nuxt/ui', '@vite-pwa/nuxt'],
  css: ['~/assets/css/main.css'],

  app: {
    // For GitHub Pages set NUXT_APP_BASE_URL=/<repo-name>/ at build time
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'Snake Tracker',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Дневник ухода за маисовым полозом' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'apple-mobile-web-app-title', content: 'Snake Tracker' },
        { name: 'theme-color', content: '#f4f1ea', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#141813', media: '(prefers-color-scheme: dark)' }
      ],
      link: [
        { rel: 'manifest', href: 'manifest.webmanifest' },
        { rel: 'icon', href: 'favicon.ico', sizes: '48x48' },
        { rel: 'icon', href: 'logo.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: 'apple-touch-icon-180x180.png' }
      ]
    }
  },

  // Hash routing: GitHub Pages has no SPA fallback, and only index.html is ever requested
  router: { options: { hashMode: true } },

  // Icons are bundled into the app: no Iconify API requests at runtime (offline)
  icon: {
    provider: 'none',
    clientBundle: { scan: true }
  },

  // No external font requests: system font stack (SF Pro on iPhone)
  fonts: { providers: { google: false, googleicons: false, bunny: false, fontshare: false, fontsource: false, adobe: false } },

  pwa: {
    registerType: 'autoUpdate',
    injectRegister: 'auto',
    manifest: {
      name: 'Snake Tracker',
      short_name: 'Snake',
      description: 'Дневник ухода за маисовым полозом',
      lang: 'ru',
      start_url: './',
      scope: './',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#f4f1ea',
      theme_color: '#3f6b3a',
      icons: [
        { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json}'],
      navigateFallback: null,
      cleanupOutdatedCaches: true
    },
    client: { installPrompt: false },
    devOptions: { enabled: false }
  }
})
