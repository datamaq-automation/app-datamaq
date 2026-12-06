import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SCRIPT_POLITICA = join(process.cwd(), 'scripts', 'verificar_politica_pr.mjs')
const SCRIPT_HOOK = join(process.cwd(), 'scripts', 'hook_aviso_pr.mjs')

interface PayloadPr {
  titulo: string
  cuerpo?: string
  commits?: string[]
  commitsCompletos?: Array<{ titulo: string; mensaje: string }>
  dcoObligatorio?: boolean
  archivos?: string[]
  numstat?: string
  limiteLineas?: number
}

function correrPolitica(payload: PayloadPr): { codigo: number; salida: string } {
  const dir = mkdtempSync(join(tmpdir(), 'politica-pr-'))
  const ruta = join(dir, 'payload.json')
  writeFileSync(ruta, JSON.stringify(payload))
  try {
    const salida = execFileSync('node', [SCRIPT_POLITICA, '--payload', ruta], {
      encoding: 'utf8',
      stdio: 'pipe',
    })
    return { codigo: 0, salida }
  } catch (error) {
    const e = error as { status: number; stdout: string; stderr: string }
    return { codigo: e.status, salida: e.stdout + e.stderr }
  }
}

function correrHook(comando: string): { codigo: number; stdout: string; stderr: string } {
  const res = spawnSync('node', [SCRIPT_HOOK], {
    input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: comando } }),
    encoding: 'utf8',
  })
  return { codigo: res.status ?? -1, stdout: res.stdout ?? '', stderr: res.stderr ?? '' }
}

describe('scripts/verificar_politica_pr.mjs (CI-8)', () => {
  it('pasa con título/commits Conventional Commits, capa única y <= 500 líneas', () => {
    const r = correrPolitica({
      titulo: 'chore(ci): agrega verificación de política de PR (#213)',
      commits: ['chore(ci): crea script verificar_politica_pr', 'test(ci): cubre casos base'],
      archivos: ['scripts/verificar_politica_pr.mjs', 'tests/unit/politicaPr.test.ts'],
      numstat: '120\t10\tscripts/verificar_politica_pr.mjs\n80\t0\ttests/unit/politicaPr.test.ts',
    })
    expect(r.codigo).toBe(0)
    expect(r.salida).toContain('Política de PR (CI-8) OK')
  })

  it('rechaza título y commits fuera de Conventional Commits', () => {
    const r = correrPolitica({
      titulo: 'Actualiza scripts de CI sin prefijo',
      commits: ['WIP arreglando cosas'],
      archivos: ['scripts/verificar_politica_pr.mjs'],
      numstat: '10\t2\tscripts/verificar_politica_pr.mjs',
    })
    expect(r.codigo).toBe(1)
    expect(r.salida).toContain('Título de PR fuera de Conventional Commits')
    expect(r.salida).toContain('Commit fuera de Conventional Commits')
  })

  it('rechaza mezcla de capas tooling y src/ sin justificación explícita', () => {
    const r = correrPolitica({
      titulo: 'chore(ci): mezcla prohibida',
      commits: ['chore(ci): toca script y src'],
      archivos: ['.github/workflows/ci.yml', 'src/main.ts'],
      numstat: '10\t2\t.github/workflows/ci.yml\n5\t1\tsrc/main.ts',
    })
    expect(r.codigo).toBe(1)
    expect(r.salida).toContain('Mezcla de capas prohibida')
  })

  it('acepta mezcla de capas si el cuerpo incluye excepción justificada', () => {
    const r = correrPolitica({
      titulo: 'chore(ci): migración acoplada excepcional',
      cuerpo: 'Capas justificadas: el ajuste de tsconfig requiere cambio mínimo en src.',
      commits: ['chore(ci): ajuste acoplado'],
      archivos: ['scripts/verificar_politica_pr.mjs', 'src/main.ts'],
      numstat: '15\t0\tscripts/verificar_politica_pr.mjs\n2\t1\tsrc/main.ts',
    })
    expect(r.codigo).toBe(0)
    expect(r.salida).toContain('Política de PR (CI-8) OK')
  })

  it('rechaza PR que supera 500 líneas de diff relevantes', () => {
    const r = correrPolitica({
      titulo: 'refactor(ui): cambio demasiado grande',
      commits: ['refactor(ui): reescribe módulo'],
      archivos: ['src/modulo.ts'],
      numstat: '420\t110\tsrc/modulo.ts',
    })
    expect(r.codigo).toBe(1)
    expect(r.salida).toContain('Tamaño de diff excedido: 530 líneas')
  })

  it('excluye package-lock.json y binarios del conteo de 500 líneas', () => {
    const r = correrPolitica({
      titulo: 'chore(deps): actualiza lockfile e ícono',
      commits: ['chore(deps): actualiza dependencias'],
      archivos: ['package.json', 'package-lock.json', 'public/icono.png'],
      numstat: '4\t2\tpackage.json\n1800\t900\tpackage-lock.json\n-\t-\tpublic/icono.png',
    })
    expect(r.codigo).toBe(0)
    expect(r.salida).toContain('6 líneas relevantes')
  })

  it('permite superar 500 líneas con override "Tamaño justificado:" en el cuerpo', () => {
    const r = correrPolitica({
      titulo: 'refactor(ui): migración mecánica grande',
      cuerpo: 'Resumen.\nTamaño justificado: renombrado mecánico en 40 archivos.',
      commits: ['refactor(ui): renombra símbolos'],
      archivos: ['src/modulo.ts'],
      numstat: '600\t50\tsrc/modulo.ts',
    })
    expect(r.codigo).toBe(0)
    expect(r.salida).toContain('Política de PR (CI-8) OK')
  })

  it('no exige Signed-off-by cuando dcoObligatorio es false (modo actual)', () => {
    const r = correrPolitica({
      titulo: 'chore(ci): cambio sin DCO obligatorio aún',
      commitsCompletos: [{ titulo: 'chore(ci): ajuste', mensaje: 'chore(ci): ajuste' }],
      dcoObligatorio: false,
      archivos: ['scripts/verificar_politica_pr.mjs'],
      numstat: '5\t2\tscripts/verificar_politica_pr.mjs',
    })
    expect(r.codigo).toBe(0)
  })

  it('rechaza commits sin Signed-off-by cuando dcoObligatorio es true', () => {
    const r = correrPolitica({
      titulo: 'chore(ci): exige DCO',
      commitsCompletos: [
        { titulo: 'chore(ci): sin firma', mensaje: 'chore(ci): sin firma' },
        {
          titulo: 'test(ci): con firma',
          mensaje: 'test(ci): con firma\n\nSigned-off-by: Dev <dev@datamaq.com.ar>',
        },
      ],
      dcoObligatorio: true,
      archivos: ['scripts/verificar_politica_pr.mjs'],
      numstat: '5\t2\tscripts/verificar_politica_pr.mjs',
    })
    expect(r.codigo).toBe(1)
    expect(r.salida).toContain('Commit sin firma DCO (Signed-off-by): "chore(ci): sin firma"')
    expect(r.salida).not.toContain('test(ci): con firma')
  })

  it('acepta el PR cuando todos los commits tienen Signed-off-by y dcoObligatorio es true', () => {
    const r = correrPolitica({
      titulo: 'chore(ci): todos firmados',
      commitsCompletos: [
        {
          titulo: 'chore(ci): firma válida',
          mensaje: 'chore(ci): firma válida\n\nSigned-off-by: Dev <dev@datamaq.com.ar>',
        },
      ],
      dcoObligatorio: true,
      archivos: ['scripts/verificar_politica_pr.mjs'],
      numstat: '5\t2\tscripts/verificar_politica_pr.mjs',
    })
    expect(r.codigo).toBe(0)
  })
})

describe('scripts/hook_aviso_pr.mjs (PreToolUse modo aviso)', () => {
  it('ignora comandos que no son gh pr create/edit y sale con 0', () => {
    const r = correrHook('git status --short')
    expect(r.codigo).toBe(0)
    expect(r.stderr).toBe('')
  })

  it('emite aviso sin bloquear (exit 0) en gh pr create con título inválido', () => {
    const r = correrHook('gh pr create --base develop --title "PR sin prefijo" --body "Detalle"')
    expect(r.codigo).toBe(0)
    expect(r.stderr).toContain('[CI-8 aviso]')
    expect(r.stderr).toContain('Conventional Commits')
  })

  it('emite aviso sin bloquear (exit 0) en gh pr edit con título inválido', () => {
    const r = correrHook('gh pr edit 99 --title "Titulo invalido"')
    expect(r.codigo).toBe(0)
    expect(r.stderr).toContain('[CI-8 aviso]')
  })
})

describe('integración CI-8 en .github/workflows/ci.yml', () => {
  it('incluye scripts/* en el detector de cambios relevantes y el job politica-pr con DCO obligatorio hacia develop', () => {
    const contenido = readFileSync(join(process.cwd(), '.github/workflows/ci.yml'), 'utf8')
    expect(contenido).toContain('scripts/*')
    expect(contenido).toContain('node scripts/verificar_politica_pr.mjs')
    expect(contenido).toContain('DCO_OBLIGATORIO:')
    expect(contenido).toContain("github.base_ref != 'main'")
  })
})
