import { VitePWA } from 'vite-plugin-pwa'
import type { Plugin } from 'vite'

/**
 * Configuración de PWA (Fase 0 del plan Android — TWA/Trusted Web Activity).
 *
 * Objetivo: hacer la SPA instalable (manifest + service worker) sin tocar el
 * comportamiento de telemetría en vivo. El service worker sólo cachea el
 * "app shell" (JS/CSS/HTML/fuentes/íconos) generado por el build; las
 * llamadas a `/api` y al WebSocket `/ws` nunca pasan por caché — la
 * telemetría siempre debe leerse en vivo del backend (regla Thin Client).
 */
export function configurarPWA(): Plugin[] {
  return VitePWA({
    registerType: 'autoUpdate',
    injectRegister: 'auto',
    manifest: {
      id: '/',
      name: 'DataMaq — Telemetría Industrial',
      short_name: 'DataMaq',
      description: 'Monitoreo de telemetría eléctrica industrial en tiempo real.',
      lang: 'es-AR',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait-primary',
      background_color: '#0f1b3a',
      theme_color: '#ff6a00',
      icons: [
        {
          // TODO(Android D-0): reemplazar por PNG maskable 192x192 y 512x512
          // (Play Store / Lighthouse exigen raster para el ícono adaptativo).
          // El SVG cubre instalación PWA en navegadores modernos mientras tanto.
          src: '/favicon.svg',
          sizes: 'any',
          type: 'image/svg+xml',
          purpose: 'any',
        },
      ],
    },
    workbox: {
      // Sólo el app shell del build (JS/CSS/HTML/fuentes/íconos) entra al precache.
      globPatterns: ['**/*.{js,css,html,svg,woff2}'],
      navigateFallbackDenylist: [/^\/api\//, /^\/ws\//],
      runtimeCaching: [
        {
          // Telemetría y auth: nunca servidos desde caché, ni siquiera como fallback.
          urlPattern: /\/(api|ws)\//,
          handler: 'NetworkOnly',
        },
      ],
    },
  })
}
