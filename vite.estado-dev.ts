import { execSync } from 'node:child_process'
import type { Plugin } from 'vite'

export interface EstadoDev {
  rama: string
  commit: string
  sucio: boolean
}

/**
 * Normaliza las salidas de los comandos de git para armar el estado de desarrollo.
 * Si la rama está vacía o es 'HEAD' (detached HEAD), se expone '(sin rama)'.
 */
export function armarEstadoDev(
  salidaRama: string,
  salidaCommit: string,
  salidaStatus: string,
): EstadoDev {
  const ramaLimpia = salidaRama.trim()
  const rama = !ramaLimpia || ramaLimpia === 'HEAD' ? '(sin rama)' : ramaLimpia
  const commitLimpio = salidaCommit.trim()
  const commit = commitLimpio.length > 0 ? commitLimpio : 'desconocido'
  const sucio = salidaStatus.trim().length > 0

  return { rama, commit, sucio }
}

/**
 * Consulta git en tiempo de ejecución para obtener el estado actual del repositorio de trabajo.
 */
export function obtenerEstadoGitActual(
  ejecutor: (cmd: string) => string = (cmd) =>
    execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString(),
): EstadoDev {
  let salidaRama = ''
  let salidaCommit = ''
  let salidaStatus = ''

  try {
    salidaRama = ejecutor('git rev-parse --abbrev-ref HEAD')
  } catch {
    salidaRama = ''
  }

  try {
    salidaCommit = ejecutor('git rev-parse --short HEAD')
  } catch {
    salidaCommit = ''
  }

  try {
    salidaStatus = ejecutor('git status --porcelain')
  } catch {
    salidaStatus = ''
  }

  return armarEstadoDev(salidaRama, salidaCommit, salidaStatus)
}

/**
 * Plugin de Vite que expone GET /__estado-dev exclusivamente en el servidor de desarrollo.
 * En vite build no se activa debido a `apply: 'serve'`.
 */
export function pluginEstadoDev(): Plugin {
  return {
    name: 'vite-plugin-estado-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlLimpia = req.url?.split('?')[0]
        if (req.method === 'GET' && urlLimpia === '/__estado-dev') {
          const estado = obtenerEstadoGitActual()
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.statusCode = 200
          res.end(JSON.stringify(estado))
          return
        }
        next()
      })
    },
  }
}
