/** Versión del build inyectada en tiempo de compilación (vite.config.ts). */

declare const __APP_VERSION__: string | undefined
declare const __APP_BRANCH__: string | undefined
declare const __APP_BUILD_DATE__: string | undefined

export interface VersionApp {
  version: string
  rama: string
  fechaBuild: string
}

export function obtenerVersion(): VersionApp {
  return {
    version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev',
    rama: typeof __APP_BRANCH__ === 'string' ? __APP_BRANCH__ : '',
    fechaBuild: typeof __APP_BUILD_DATE__ === 'string' ? __APP_BUILD_DATE__ : '',
  }
}

/** Repositorio público del código fuente (AGPL-3.0-or-later, ver `LICENSE`). */
export const REPO_CODIGO_FUENTE = 'https://github.com/datamaq-automation/app-datamaq'

const HASH_COMMIT = /^[0-9a-f]{7,40}$/

/**
 * Enlace al código fuente de la versión desplegada, que la AGPL §13 obliga a ofrecer a quien usa
 * la app por red. Con un hash de commit apunta a ese árbol; sin él (build local, git ausente) cae a
 * la raíz del repositorio.
 */
export function urlCodigoFuente(version: string): string {
  return HASH_COMMIT.test(version) ? `${REPO_CODIGO_FUENTE}/tree/${version}` : REPO_CODIGO_FUENTE
}
