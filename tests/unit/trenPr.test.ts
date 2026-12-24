import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'

const SCRIPT = resolve(process.cwd(), 'scripts/tren-pr.sh')
const GAUNTLET = 'Gauntlet (lint, tipos, formato, arquitectura, cobertura, build)'
const POLITICA = 'Política de PR (CI-8)'

let dir: string

/** `gh` simulado: responde desde archivos y anota cada llamada. */
const GH = `#!/bin/bash
d="$GH_FALSO"; echo "$*" >> "$d/llamadas"
case "$1 $2" in
  "pr view") cat "$d/ver-$3" ;;
  "pr checks") if [[ "$*" == *--json* ]]; then cat "$d/checks"; else exit "$(cat "$d/checks-salida")"; fi ;;
  "pr update-branch") [ -e "$d/conflicto" ] && exit 1; echo 0 > "$d/atras"; sed -i 's/viejo/nuevo/' "$d/ver-$3" ;;
  "pr merge") sed -i 's/OPEN/MERGED/' "$d/ver-$3" ;;
  "api "*) cat "$d/atras" ;;
esac
`

function escribir(nombre: string, texto: string): void {
  writeFileSync(join(dir, nombre), texto)
}

function pr(
  n: number,
  campos: Partial<Record<'base' | 'estado' | 'borrador' | 'fusion', string>> = {},
): void {
  const { base = 'develop', estado = 'OPEN', borrador = 'false', fusion = 'MERGEABLE' } = campos
  escribir(`ver-${n}`, [estado, base, borrador, fusion, 'sha-viejo'].join('\t') + '\n')
}

function checks(gauntlet: string): void {
  escribir('checks', `${gauntlet}\t${GAUNTLET}\npass\t${POLITICA}\n`)
}

function correr(...prs: string[]) {
  const r = spawnSync(SCRIPT, prs, {
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${join(dir, 'bin')}:${process.env.PATH}`,
      GH_FALSO: dir,
      TREN_PAUSA: '0.01',
      TREN_INTENTOS: '3',
    },
  })
  const registro = join(dir, 'llamadas')
  const llamadas = existsSync(registro) ? readFileSync(registro, 'utf8') : ''
  return { codigo: r.status, salida: r.stdout + r.stderr, llamadas }
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'tren-'))
  mkdirSync(join(dir, 'bin'))
  writeFileSync(join(dir, 'bin', 'gh'), GH)
  chmodSync(join(dir, 'bin', 'gh'), 0o755)
  escribir('atras', '0\n')
  escribir('checks-salida', '0')
  checks('pass')
  pr(7)
})

describe('scripts/tren-pr.sh', { timeout: 30_000 }, () => {
  it('mergea en orden los PR que están al día y en verde', () => {
    pr(8)
    const r = correr('7', '8')
    expect(r.salida).toContain('#8 mergeado')
    expect(r.codigo).toBe(0)
    expect(r.llamadas).not.toContain('update-branch')
    expect(r.llamadas.indexOf('pr merge 7')).toBeLessThan(r.llamadas.indexOf('pr merge 8'))
  })

  it('actualiza una rama atrasada y mergea el commit nuevo, no el viejo', () => {
    escribir('atras', '2\n')
    const r = correr('7')
    expect(r.codigo).toBe(0)
    expect(r.llamadas).toContain('pr update-branch 7')
    expect(r.llamadas).toMatch(/pr merge 7 .*--match-head-commit sha-nuevo/)
  })

  it('rechaza un PR a main sin tocar nada, aunque sea el último de la lista', () => {
    pr(8, { base: 'main' })
    const r = correr('7', '8')
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('apunta a main')
    expect(r.llamadas).not.toMatch(/pr merge|update-branch/)
  })

  it.each(['fail', 'cancel'])('frena ante un check en rojo (%s) y no sigue con el próximo', (c) => {
    pr(8)
    checks(c)
    const r = correr('7', '8')
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('en rojo')
    expect(r.llamadas).not.toContain('pr merge')
  })

  it('frena ante un conflicto, informado por GitHub o al actualizar', () => {
    pr(7, { fusion: 'CONFLICTING' })
    expect(correr('7').salida).toContain('conflicto')
    pr(7)
    escribir('atras', '1\n')
    escribir('conflicto', '')
    const r = correr('7')
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('conflicto')
    expect(r.llamadas).not.toContain('pr merge')
  })

  it.each([
    ['pendientes', () => checks('pending')],
    ['sin publicar', () => escribir('checks', '')],
    ['sin el Gauntlet', () => escribir('checks', `pass\t${POLITICA}\n`)],
    ['omitidos', () => checks('skipping')],
  ])('no mergea con los checks %s', (_caso, preparar) => {
    preparar()
    const r = correr('7')
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('a tiempo')
    expect(r.llamadas).not.toContain('pr merge')
  })

  it('no mergea si la verificación final de gh pr checks no da verde', () => {
    escribir('checks-salida', '8')
    const r = correr('7')
    expect(r.codigo).not.toBe(0)
    expect(r.llamadas).not.toContain('pr merge')
  })

  it('rechaza borradores, PR cerrados y argumentos que no son números', () => {
    pr(7, { borrador: 'true' })
    expect(correr('7').codigo).not.toBe(0)
    pr(7, { estado: 'CLOSED' })
    expect(correr('7').codigo).not.toBe(0)
    expect(correr('develop').codigo).not.toBe(0)
    expect(correr().codigo).not.toBe(0)
    expect(correr('7').llamadas).not.toContain('pr merge')
  })
})

describe('scripts/tren-pr.sh --revisar', { timeout: 30_000 }, () => {
  /** Repo temporal con develop y dos ramas apiladas de 300 líneas cada una. */
  function repoApilado() {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/.test(k)))
    const git = (...args: string[]) =>
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', ...args], {
        cwd: dir,
        env,
        stdio: 'pipe',
      })
    const commit = (archivo: string, lineas: number) => {
      writeFileSync(join(dir, archivo), 'x\n'.repeat(lineas))
      git('add', archivo)
      git('commit', '-qm', archivo)
    }
    git('init', '-q', '-b', 'develop')
    commit('base.txt', 1)
    git('update-ref', 'refs/remotes/origin/develop', 'HEAD')
    git('switch', '-qc', 'uno')
    commit('uno.txt', 300)
    git('switch', '-qc', 'dos')
    commit('dos.txt', 300)
    git('switch', '-qc', 'enorme')
    commit('enorme.txt', 700)
    return (...ramas: string[]) =>
      spawnSync(SCRIPT, ['--revisar', ...ramas], { cwd: dir, env, encoding: 'utf8' })
  }

  it('avisa antes de subir una rama que excede el tope solo por estar apilada', () => {
    const revisar = repoApilado()
    const r = revisar('uno', 'dos')
    expect(r.status).toBe(1)
    expect(r.stdout).toContain('uno: 300 líneas, entra')
    expect(r.stdout).toContain('dos: 600 líneas contra develop, 300 propias')
    expect(r.stdout).toContain('cuando uno esté mergeada')
    expect(revisar('uno').status).toBe(0)
  })

  it('distingue la que excede por sí sola', () => {
    expect(repoApilado()('uno', 'dos', 'enorme').stdout).toContain('enorme: 700 líneas propias')
  })
})
