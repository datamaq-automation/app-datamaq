import type { ProxyOptions } from 'vite'

/** Destinos por defecto del servidor proxy de desarrollo (Node.js). */
export const DEFAULT_LOCAL_API_URL = 'http://localhost:8000'
export const DEFAULT_LOCAL_WS_URL = 'ws://localhost:8000'
export const DEFAULT_PROD_API_URL = 'https://api.datamaq.com.ar'
export const DEFAULT_PROD_WS_URL = 'wss://api.datamaq.com.ar'

export function resolverProxyConfig(
  mode: string,
  env: Record<string, string>,
): Record<string, ProxyOptions> {
  const backendTarget =
    env.VITE_BACKEND_TARGET || (mode === 'prod' || mode === 'production' ? 'prod' : 'local')

  const esProdBackend = backendTarget === 'prod' || backendTarget === 'production'

  const apiTarget = esProdBackend
    ? env.VITE_PROD_API_URL || DEFAULT_PROD_API_URL
    : env.VITE_LOCAL_API_URL || DEFAULT_LOCAL_API_URL

  const wsTarget = esProdBackend
    ? env.VITE_PROD_WS_URL || DEFAULT_PROD_WS_URL
    : env.VITE_LOCAL_WS_URL || DEFAULT_LOCAL_WS_URL

  return {
    '/api': {
      target: apiTarget,
      changeOrigin: true,
      secure: esProdBackend,
      cookieDomainRewrite: 'localhost',
      configure: (proxy) => {
        proxy.on('proxyRes', (proxyRes) => {
          const setCookie = proxyRes.headers['set-cookie']
          if (setCookie) {
            proxyRes.headers['set-cookie'] = (
              Array.isArray(setCookie) ? setCookie : [setCookie]
            ).map((cookie) =>
              cookie
                .replace(/;\s*Secure/gi, '')
                .replace(/;\s*Domain=[^;]+/gi, '')
                .replace(/;\s*SameSite=Strict/gi, '; SameSite=Lax'),
            )
          }
        })
      },
    },
    '/ws': {
      target: wsTarget,
      ws: true,
      changeOrigin: true,
    },
  }
}
