/** Versión del build inyectada en tiempo de compilación (vite.config.ts). */

declare const __APP_VERSION__: string | undefined
declare const __APP_BUILD_DATE__: string | undefined

export interface VersionApp {
  version: string
  fechaBuild: string
}

export function obtenerVersion(): VersionApp {
  return {
    version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev',
    fechaBuild: typeof __APP_BUILD_DATE__ === 'string' ? __APP_BUILD_DATE__ : '',
  }
}
