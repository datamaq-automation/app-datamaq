#!/usr/bin/env node
// Valida la política de PR (CI-8 / D78):
// 1. Título del PR y commits en Conventional Commits (tipos estándar en minúscula).
// 2. Separación de capas: no mezclar tooling (scripts/, .github/, .husky/) con producto (src/)
//    salvo excepción explícita `Capas justificadas: <motivo>` en el cuerpo del PR.
// 3. Tope de 500 líneas de diff por PR (excluyendo package-lock.json y binarios),
//    salvo override explícito `Tamaño justificado: <motivo>` en el cuerpo del PR.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const TIPOS_CONVENTIONAL = [
  'feat',
  'fix',
  'chore',
  'docs',
  'refactor',
  'test',
  'ci',
  'perf',
  'build',
  'style',
]

export const LIMITE_LINEAS_DEFECTO = 500

const REGEX_CONVENTIONAL = new RegExp(
  `^(${TIPOS_CONVENTIONAL.join('|')})(\\([a-z0-9._/-]+\\))?!?: \\S`,
)
const REGEX_TOOLING = /^(scripts|\.github|\.husky)\//
const REGEX_PRODUCTO = /^src\//
const REGEX_BINARIO = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|eot|pdf|zip|tar|gz|mp4|mp3)$/i
const REGEX_OVERRIDE_TAMANIO = /^tama[nñ]o justificado:\s*\S+/im
const REGEX_OVERRIDE_CAPAS = /^(?:capas justificadas|excepci[oó]n de capas):\s*\S+/im
const REGEX_DCO_SIGNOFF = /^Signed-off-by:\s+\S.+\s+<[^<>\s]+@[^<>\s]+>$/im

export function tieneDcoSignoff(texto) {
  if (typeof texto !== 'string') return false
  return REGEX_DCO_SIGNOFF.test(texto)
}

export function esConventionalCommit(texto) {
  if (typeof texto !== 'string') return false
  return REGEX_CONVENTIONAL.test(texto.trim())
}

export function esArchivoExcluidoTamanio(ruta) {
  if (typeof ruta !== 'string' || ruta.length === 0) return true
  if (ruta === 'package-lock.json' || ruta.endsWith('/package-lock.json')) return true
  return REGEX_BINARIO.test(ruta)
}

export function parsearNumstat(salida) {
  if (typeof salida !== 'string' || salida.trim() === '') return []
  const resultado = []
  for (const linea of salida.split(/\r?\n/)) {
    if (!linea.trim()) continue
    const [agregadas, eliminadas, ...resto] = linea.split('\t')
    const ruta = resto.join('\t').trim()
    if (!ruta) continue
    if (agregadas === '-' || eliminadas === '-') {
      resultado.push({ ruta, lineas: 0, binario: true })
      continue
    }
    const lineas = Number(agregadas) + Number(eliminadas)
    resultado.push({ ruta, lineas: Number.isFinite(lineas) ? lineas : 0, binario: false })
  }
  return resultado
}

export function evaluarPoliticaPr({
  titulo = '',
  cuerpo = '',
  commits = [],
  commitsCompletos = [],
  dcoObligatorio = false,
  archivos = [],
  cambiosPorArchivo = [],
  limiteLineas = LIMITE_LINEAS_DEFECTO,
}) {
  const errores = []
  const advertencias = []

  if (!esConventionalCommit(titulo)) {
    errores.push(
      `Título de PR fuera de Conventional Commits (${TIPOS_CONVENTIONAL.join('|')}): "${titulo}"`,
    )
  }

  for (const mensaje of commits) {
    if (/^Merge\b/i.test(mensaje.trim())) continue
    if (!esConventionalCommit(mensaje)) {
      errores.push(`Commit fuera de Conventional Commits: "${mensaje}"`)
    }
  }

  if (dcoObligatorio) {
    const listaDco =
      commitsCompletos.length > 0
        ? commitsCompletos
        : commits.map((msg) => ({ titulo: msg.split(/\r?\n/)[0] ?? '', mensaje: msg }))
    for (const item of listaDco) {
      const texto = item.mensaje ?? ''
      const tituloCommit = item.titulo ?? texto.split(/\r?\n/)[0] ?? ''
      if (/^Merge\b/i.test(tituloCommit.trim())) continue
      if (!tieneDcoSignoff(texto)) {
        errores.push(
          `Commit sin firma DCO (Signed-off-by): "${tituloCommit}". Usá \`git commit -s\`.`,
        )
      }
    }
  }

  const rutas =
    archivos.length > 0 ? archivos : cambiosPorArchivo.map((item) => item.ruta).filter(Boolean)
  const tieneTooling = rutas.some((ruta) => REGEX_TOOLING.test(ruta))
  const tieneProducto = rutas.some((ruta) => REGEX_PRODUCTO.test(ruta))
  const overrideCapas = REGEX_OVERRIDE_CAPAS.test(cuerpo)

  if (tieneTooling && tieneProducto && !overrideCapas) {
    errores.push(
      'Mezcla de capas prohibida: no combinar tooling (scripts/, .github/, .husky/) con producto (src/) en el mismo PR. Si es excepcional, justificá con "Capas justificadas: <motivo>" en el cuerpo.',
    )
  } else if (tieneTooling && tieneProducto && overrideCapas) {
    advertencias.push('Mezcla de capas aceptada por excepción explícita en el cuerpo del PR.')
  }

  const totalLineas = cambiosPorArchivo.reduce((acc, item) => {
    if (item.binario || esArchivoExcluidoTamanio(item.ruta)) return acc
    return acc + (Number.isFinite(item.lineas) ? item.lineas : 0)
  }, 0)

  const overrideTamanio = REGEX_OVERRIDE_TAMANIO.test(cuerpo)
  if (totalLineas > limiteLineas && !overrideTamanio) {
    errores.push(
      `Tamaño de diff excedido: ${totalLineas} líneas (máximo ${limiteLineas}). Dividí el PR o justificá con "Tamaño justificado: <motivo>" en el cuerpo.`,
    )
  } else if (totalLineas > limiteLineas && overrideTamanio) {
    advertencias.push(
      `Tamaño de diff (${totalLineas} líneas > ${limiteLineas}) aceptado por override "Tamaño justificado:" en el cuerpo.`,
    )
  }

  return {
    ok: errores.length === 0,
    errores,
    advertencias,
    resumen: { totalLineas, tieneTooling, tieneProducto },
  }
}

function ejecutarGit(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

export function recolectarDesdeGit(baseRef, headRef = 'HEAD', cwd = process.cwd()) {
  const rango = `${baseRef}...${headRef}`
  const salidaArchivos = ejecutarGit(['diff', '--name-only', rango], cwd)
  const archivos = salidaArchivos
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  const salidaNumstat = ejecutarGit(['diff', '--numstat', rango], cwd)
  const cambiosPorArchivo = parsearNumstat(salidaNumstat)
  const salidaCommits = ejecutarGit(
    ['log', '--no-merges', '--format=%B%x1e', `${baseRef}..${headRef}`],
    cwd,
  )
  const commitsCompletos = salidaCommits
    .split('\x1e')
    .map((bloque) => bloque.trim())
    .filter(Boolean)
    .map((mensaje) => ({
      titulo: mensaje.split(/\r?\n/)[0]?.trim() ?? '',
      mensaje,
    }))
  const commits = commitsCompletos.map((c) => c.titulo).filter(Boolean)
  return { archivos, cambiosPorArchivo, commits, commitsCompletos }
}

function parsearArgs(argv) {
  const opts = {}
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--payload') opts.payload = argv[++i]
    else if (arg === '--base') opts.base = argv[++i]
    else if (arg === '--head') opts.head = argv[++i]
    else if (arg === '--title') opts.title = argv[++i]
    else if (arg === '--body') opts.body = argv[++i]
    else if (arg === '--max-lines') opts.maxLines = Number(argv[++i])
  }
  return opts
}

function main() {
  const opts = parsearArgs(process.argv.slice(2))
  const rutaPayload = opts.payload ?? process.env.POLITICA_PR_PAYLOAD
  let entrada

  if (rutaPayload) {
    const datos = JSON.parse(readFileSync(rutaPayload, 'utf8'))
    const cambiosPorArchivo =
      datos.cambiosPorArchivo ?? (datos.numstat ? parsearNumstat(datos.numstat) : [])
    entrada = {
      titulo: datos.titulo ?? '',
      cuerpo: datos.cuerpo ?? '',
      commits: datos.commits ?? [],
      commitsCompletos: datos.commitsCompletos ?? [],
      dcoObligatorio: datos.dcoObligatorio ?? process.env.DCO_OBLIGATORIO === 'true',
      archivos: datos.archivos ?? [],
      cambiosPorArchivo,
      limiteLineas: datos.limiteLineas ?? opts.maxLines ?? LIMITE_LINEAS_DEFECTO,
    }
  } else {
    const baseRef = opts.base ?? process.env.BASE_SHA ?? 'origin/develop'
    const headRef = opts.head ?? process.env.HEAD_SHA ?? 'HEAD'
    const gitDatos = recolectarDesdeGit(baseRef, headRef)
    entrada = {
      titulo: opts.title ?? process.env.PR_TITLE ?? '',
      cuerpo: opts.body ?? process.env.PR_BODY ?? '',
      dcoObligatorio: process.env.DCO_OBLIGATORIO === 'true',
      ...gitDatos,
      limiteLineas:
        opts.maxLines ??
        (process.env.PR_MAX_LINES ? Number(process.env.PR_MAX_LINES) : LIMITE_LINEAS_DEFECTO),
    }
  }

  const resultado = evaluarPoliticaPr(entrada)
  for (const aviso of resultado.advertencias) {
    console.warn(`[CI-8 aviso] ${aviso}`)
  }
  if (!resultado.ok) {
    console.error('Política de PR (CI-8) incumplida:')
    for (const err of resultado.errores) console.error(`  - ${err}`)
    process.exit(1)
  }
  console.log(
    `Política de PR (CI-8) OK: ${resultado.resumen.totalLineas} líneas relevantes, capas y formato válidos.`,
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
