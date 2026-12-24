// Puertos de desarrollo de cada checkout. El principal usa 5173 y 5174; cada worktree tiene los
// suyos, guardados en su carpeta de git (no ensucian el árbol ni necesitan .gitignore).
// Uso: node scripts/puertos.mjs elegir|asignar <carpeta>
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { connect } from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const PUERTOS_POR_DEFECTO = { app: 5173, roles: 5174 }
const PRIMERO = 5183
const PASO = 10
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** Un hook de git exporta GIT_DIR y apuntaría siempre al mismo checkout. */
function git(cwd, ...args) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/.test(k)))
  return execFileSync('git', args, {
    cwd,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim()
}

const archivo = (raiz) =>
  git(raiz, 'rev-parse', '--path-format=absolute', '--git-path', 'puertos-worktree.json')

function guardados(raiz) {
  try {
    const { app, roles } = JSON.parse(readFileSync(archivo(raiz), 'utf8'))
    return Number.isInteger(app) && Number.isInteger(roles) ? { app, roles } : null
  } catch {
    return null
  }
}

export function resolverPuertos(raiz = RAIZ) {
  let esWorktree = false
  try {
    const [propio, comun] = git(
      raiz,
      'rev-parse',
      '--path-format=absolute',
      '--git-dir',
      '--git-common-dir',
    ).split('\n')
    esWorktree = propio !== comun
  } catch {
    // Sin git (p. ej. un paquete descargado): puertos por defecto.
  }
  return { ...((esWorktree && guardados(raiz)) || PUERTOS_POR_DEFECTO), esWorktree }
}

const ocupado = (port) =>
  new Promise((listo) => {
    const s = connect({ port, host: '127.0.0.1' })
    s.once('connect', () => {
      s.destroy()
      listo(true)
    })
    s.once('error', () => listo(false))
  })

async function elegir(raiz) {
  const tomados = new Set(
    git(raiz, 'worktree', 'list', '--porcelain')
      .split('\n')
      .filter((l) => l.startsWith('worktree '))
      .map((l) => guardados(l.slice('worktree '.length))?.app),
  )
  for (let app = PRIMERO; app < 6000; app += PASO) {
    if (tomados.has(app) || (await ocupado(app)) || (await ocupado(app + 1))) continue
    return { app, roles: app + 1 }
  }
  throw new Error('No quedan puertos libres entre 5183 y 5999')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [accion, raiz = RAIZ] = process.argv.slice(2)
  if (!['elegir', 'asignar'].includes(accion)) {
    console.error('Uso: node scripts/puertos.mjs elegir|asignar <carpeta>')
    process.exit(2)
  }
  const puertos = await elegir(raiz)
  if (accion === 'asignar') writeFileSync(archivo(raiz), JSON.stringify(puertos))
  console.log(puertos.app)
}
