#!/usr/bin/env node
// Dev server de Vite contra api-dev (staging) en 127.0.0.1 (5173, o el puerto del worktree), con el proxy de /api y /ws.
// Uso: npm run dev:api-dev
//
// El navegador ve un solo origen (el dev server), así que no hacen falta CORS ni cookies
// cross-site. Nunca apunta a producción: si el destino resuelve a api.datamaq.com.ar o al
// puerto 8885, el script aborta antes de levantar nada.
//
// Este script fija VITE_BACKEND_TARGET y VITE_DEV_API_URL en process.env. Vite no sobreescribe
// variables ya definidas con los .env, así que un .env local no puede redirigir el proxy.
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { resolverPuertos } from './puertos.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DESTINO_POR_DEFECTO = 'https://api-dev.datamaq.com.ar'
const HOSTS_PRODUCCION = ['api.datamaq.com.ar']
const PUERTO_PRODUCCION = '8885'
const TARGETS_PRODUCCION = ['prod', 'production']

function fallar(mensaje) {
  console.error(`\n✖ dev:api-dev abortado: ${mensaje}\n`)
  process.exit(1)
}

const target = process.env.VITE_BACKEND_TARGET
if (TARGETS_PRODUCCION.includes(target)) {
  fallar(`VITE_BACKEND_TARGET=${target} apunta a producción. Este script solo usa api-dev.`)
}
if (target && target !== 'dev') {
  fallar(`VITE_BACKEND_TARGET=${target} no es 'dev'. Para otro destino usá npm run dev.`)
}

const destino = process.env.VITE_DEV_API_URL || DESTINO_POR_DEFECTO
let url
try {
  url = new URL(destino)
} catch {
  fallar(`VITE_DEV_API_URL no es una URL válida: ${destino}`)
}
if (HOSTS_PRODUCCION.includes(url.hostname) || url.port === PUERTO_PRODUCCION) {
  fallar(`VITE_DEV_API_URL=${destino} apunta a producción (api.datamaq.com.ar / 8885).`)
}

const viteBin = path.join(RAIZ, 'node_modules', 'vite', 'bin', 'vite.js')
const hijo = spawn(
  process.execPath,
  [
    viteBin,
    '--mode',
    'dev',
    '--host',
    '127.0.0.1',
    '--port',
    String(resolverPuertos(RAIZ).app),
    '--strictPort',
  ],
  {
    cwd: RAIZ,
    stdio: 'inherit',
    env: { ...process.env, VITE_BACKEND_TARGET: 'dev', VITE_DEV_API_URL: destino },
  },
)
hijo.on('exit', (codigo) => process.exit(codigo ?? 0))
