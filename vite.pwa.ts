import { VitePWA } from 'vite-plugin-pwa'
import type { Plugin } from 'vite'

import type { ConfiguracionMarca } from './src/shared/config/marcas'

/**
 * Configuración de PWA (Fase 0 del plan Android — TWA/Trusted Web Activity).
 *
 * Objetivo: hacer la SPA instalable (manifest + service worker) sin tocar el
 * comportamiento de telemetría en vivo. El service worker sólo cachea el
 * "app shell" (JS/CSS/HTML/fuentes/íconos) generado por el build; las
 * llamadas a `/api` y al WebSocket `/ws` nunca pasan por caché — la
 * telemetría siempre debe leerse en vivo del backend (regla Thin Client).
 */
export function configurarPWA(marca: ConfiguracionMarca): Plugin[] {
  return VitePWA({
    registerType: 'autoUpdate',
    injectRegister: 'auto',
    manifest: {
      id: '/',
      name: `${marca.nombreCorto} — Telemetría Industrial`,
      short_name: marca.nombreCorto,
      description: 'Monitoreo de telemetría eléctrica industrial en tiempo real.',
      lang: 'es-AR',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait-primary',
      background_color: '#0f1b3a',
      theme_color: '#ff6a00',
      icons: [
        // PNG maskable generados con `npm run icons:generate` a partir de
        // scripts/assets/pwa-icon.svg (isotipo abstracto, sin texto — mismo ícono en ambos
        // builds de marca por ahora). "any maskable" cubre tanto el ícono adaptativo de
        // Android/Play Store como el uso normal en escritorio/otros navegadores.
        {
          src: '/icons/pwa-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any maskable',
        },
        {
          src: '/icons/pwa-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable',
        },
      ],
    },
    workbox: {
      // Sólo el app shell del build (JS/CSS/HTML/fuentes/íconos) entra al precache.
      globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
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
