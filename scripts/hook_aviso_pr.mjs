#!/usr/bin/env node
// Filtro reutilizable para hook PreToolUse de Claude Code (eventos `gh pr create|gh pr edit`).
// Opera en modo aviso (siempre sale con código 0): reutiliza scripts/verificar_politica_pr.mjs
// para advertir incumplimientos de CI-8 antes de crear o editar el PR.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

import { evaluarPoliticaPr, recolectarDesdeGit } from './verificar_politica_pr.mjs'

const REGEX_GH_PR = /\bgh\s+pr\s+(create|edit)\b/

function leerFlag(comando, banderas) {
  const grupo = banderas.join('|')
  const patrones = [
    new RegExp(`(?:^|\\s)(?:${grupo})(?:=|\\s+)"((?:\\\\.|[^"\\\\])*)"`),
    new RegExp(`(?:^|\\s)(?:${grupo})(?:=|\\s+)'([^']*)'`),
    new RegExp(`(?:^|\\s)(?:${grupo})(?:=|\\s+)([^\\s"']+)`),
  ]
  for (const patron of patrones) {
    const match = comando.match(patron)
    if (match?.[1] !== undefined) return match[1].replace(/\\"/g, '"')
  }
  return ''
}

export function extraerArgsGhPr(comando) {
  if (typeof comando !== 'string' || !REGEX_GH_PR.test(comando)) return null
  const accion = comando.match(REGEX_GH_PR)?.[1] ?? 'create'
  return {
    accion,
    titulo: leerFlag(comando, ['--title', '-t']),
    cuerpo: leerFlag(comando, ['--body', '-b']),
    base: leerFlag(comando, ['--base', '-B']) || 'origin/develop',
  }
}

export function procesarEventoHook(evento, opciones = {}) {
  const comando = evento?.tool_input?.command ?? evento?.command ?? ''
  const args = extraerArgsGhPr(comando)
  if (!args) return { relevado: false, avisos: [] }

  const recolectar = opciones.recolectar ?? recolectarDesdeGit
  let gitDatos = { archivos: [], cambiosPorArchivo: [], commits: [] }
  const bases = args.base.startsWith('origin/') ? [args.base] : [args.base, `origin/${args.base}`]
  for (const baseRef of bases) {
    try {
      gitDatos = recolectar(baseRef, 'HEAD', opciones.cwd)
      break
    } catch {
      // Probamos la siguiente referencia base disponible sin bloquear.
    }
  }

  const titulo = args.titulo || gitDatos.commits[0] || ''
  const resultado = evaluarPoliticaPr({
    titulo,
    cuerpo: args.cuerpo,
    commits: gitDatos.commits,
    archivos: gitDatos.archivos,
    cambiosPorArchivo: gitDatos.cambiosPorArchivo,
    limiteLineas: opciones.limiteLineas,
  })

  const avisos = [...resultado.errores, ...resultado.advertencias]
  return { relevado: true, ok: resultado.ok, avisos, resumen: resultado.resumen }
}

function main() {
  let texto = ''
  try {
    texto = readFileSync(0, 'utf8')
  } catch {
    process.exit(0)
  }
  if (!texto.trim()) process.exit(0)

  let evento
  try {
    evento = JSON.parse(texto)
  } catch {
    process.exit(0)
  }

  const salida = procesarEventoHook(evento)
  if (salida.relevado && salida.avisos.length > 0) {
    console.error('[CI-8 aviso] Revisar antes de crear/editar el PR:')
    for (const aviso of salida.avisos) console.error(`  - ${aviso}`)
  }
  // Modo aviso: nunca bloquea la ejecución de la herramienta.
  process.exit(0)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
