import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// js-yaml no trae tipos en el repo (no se suma @types/js-yaml). Cast mínimo a lo que usa este test.
// @ts-expect-error js-yaml sin declaraciones de tipos: ver el cast de abajo
import jsYaml from 'js-yaml'

const cargarYaml = (texto: string): unknown =>
  (jsYaml as unknown as { load: (t: string) => unknown }).load(texto)

const RUTA_DEPLOY = resolve(process.cwd(), '.github/workflows/deploy.yml')
const RUTA_CI = resolve(process.cwd(), '.github/workflows/ci.yml')

/**
 * Lee un workflow parseando el YAML. Los comentarios no existen para el parser: un trigger que
 * solo aparece comentado no cuenta, y el test falla. No se compara texto.
 */
function leerWorkflow(ruta: string): unknown {
  return cargarYaml(readFileSync(ruta, 'utf-8'))
}

// Política: decisions/2026-11-21_deploys-manuales-por-devops.md (repo padre).
describe('política de deploy manual (decisions/2026-11-21_deploys-manuales-por-devops.md)', () => {
  it('deploy.yml solo se dispara con workflow_dispatch (sin push, workflow_run ni pull_request)', () => {
    const workflow = leerWorkflow(RUTA_DEPLOY) as { on?: Record<string, unknown> }
    expect(workflow.on, 'deploy.yml no tiene bloque `on:` parseable').toBeTypeOf('object')
    expect(Object.keys(workflow.on ?? {})).toEqual(['workflow_dispatch'])
  })

  it('el job gate tiene el guard de main como primer paso, con la condición de rama', () => {
    const workflow = leerWorkflow(RUTA_DEPLOY) as {
      jobs?: { gate?: { steps?: Array<{ name?: string; if?: string; run?: string }> } }
    }
    const pasos = workflow.jobs?.gate?.steps ?? []
    const guard = pasos.find((paso) => paso.name === 'Verificar que el deploy sea desde main')

    expect(guard, 'falta el paso de guard de main en el job gate').toBeDefined()
    expect(guard?.if).toContain("github.ref != 'refs/heads/main'")
    expect(guard?.run).toContain('exit 1')
    expect(pasos[0]?.name, 'el guard de main tiene que ser el primer paso de gate').toBe(
      'Verificar que el deploy sea desde main',
    )
  })
})

// Política: preparación para repo público (#129) sin romper el runner autoalojado mientras es privado.
describe('política de CI conmutada por USAR_RUNNER_PUBLICO (#129)', () => {
  it('ci.yml parametriza runs-on entre ubuntu-latest y datamaq-ci', () => {
    const workflow = leerWorkflow(RUTA_CI) as {
      permissions?: Record<string, string>
      jobs?: { gauntlet?: { 'runs-on'?: unknown }; 'politica-pr'?: { 'runs-on'?: unknown } }
    }
    expect(workflow.permissions).toEqual({ contents: 'read' })
    for (const jobName of ['gauntlet', 'politica-pr'] as const) {
      const runsOn = String(workflow.jobs?.[jobName]?.['runs-on'] ?? '')
      expect(runsOn, `ci.yml:${jobName} debe conmutar a ubuntu-latest`).toContain('ubuntu-latest')
      expect(runsOn, `ci.yml:${jobName} debe conservar fallback a datamaq-ci`).toContain(
        'datamaq-ci',
      )
      expect(runsOn).toContain('vars.USAR_RUNNER_PUBLICO')
    }
  })

  it('deploy.yml declara permisos mínimos de lectura en el nivel superior', () => {
    const workflow = leerWorkflow(RUTA_DEPLOY) as { permissions?: Record<string, string> }
    expect(workflow.permissions).toEqual({ contents: 'read' })
  })
})

const GUARDA_FORK = 'github.event.pull_request.head.repo.full_name == github.repository'

interface Job {
  'runs-on'?: unknown
  if?: string
  needs?: string | string[]
  steps?: Array<{ name?: string; if?: string; uses?: string; run?: string }>
}
interface Workflow {
  on?: Record<string, { branches?: string[] } | null>
  jobs?: Record<string, Job>
}

describe('CI-2 y seguridad de workflows públicos (#93, #129)', () => {
  it('ci.yml corre en PR hacia develop y hacia main', () => {
    const workflow = leerWorkflow(RUTA_CI) as Workflow
    expect(workflow.on?.pull_request?.branches).toEqual(['develop', 'main'])
  })

  it('ci.yml guarda el paquete compilado solo fuera de los PR, con el commit en el nombre', () => {
    const jobs = (leerWorkflow(RUTA_CI) as Workflow).jobs ?? {}
    const subidas = Object.entries(jobs).flatMap(([job, { steps }]) =>
      (steps ?? [])
        .filter((paso) => paso.uses?.startsWith('actions/upload-artifact'))
        .map((paso) => ({ job, si: paso.if, texto: JSON.stringify(paso) })),
    )
    expect(subidas.map(({ job }) => job)).toEqual(['tests', 'build'])
    const paquete = subidas.find(({ job }) => job === 'build')
    expect(paquete?.si).toBe("github.event_name != 'pull_request'")
    expect(paquete?.texto).toContain('app-paquete-${{ github.sha }}')
  })

  it('el check requerido depende de todos los jobs y corre aunque alguno falle', () => {
    const jobs = (leerWorkflow(RUTA_CI) as Workflow).jobs ?? {}
    const { gauntlet } = jobs
    // Nombre exacto que exige la protección de main.
    expect(JSON.stringify(gauntlet)).toContain(
      'Gauntlet (lint, tipos, formato, arquitectura, cobertura, build)',
    )
    // Un job omitido cuenta como aprobado: sin always(), una falla previa dejaría mergear.
    expect(gauntlet?.if).toContain('always()')
    const otros = Object.keys(jobs).filter((job) => !['gauntlet', 'politica-pr'].includes(job))
    expect([...(gauntlet?.needs ?? [])].sort()).toEqual(otros.sort())
    const control = gauntlet?.steps?.[0]?.run ?? ''
    for (const job of otros) expect(control).toContain(`"$${job.toUpperCase()}" = success`)
  })

  it('los jobs paralelos cubren todos los pasos del gauntlet local', () => {
    const jobs = (leerWorkflow(RUTA_CI) as Workflow).jobs ?? {}
    const comandos = Object.values(jobs)
      .flatMap(({ steps }) => (steps ?? []).map((paso) => paso.run ?? ''))
      .join('\n')
    const paquete = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8')) as {
      scripts: Record<string, string>
    }
    const equivalentes: Record<string, string> = {
      'npm run test:coverage': 'npx vitest run --merge-reports=blob-report --coverage',
      'npm run build': 'npx vite build',
    }
    for (const paso of (paquete.scripts.gauntlet ?? '').split(' && ')) {
      expect(comandos).toContain(equivalentes[paso] ?? paso)
    }
  })

  it('los workflows de asistentes Claude fueron retirados para repo público (#129)', () => {
    expect(existsSync(resolve(process.cwd(), '.github/workflows/claude.yml'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), '.github/workflows/claude-code-review.yml'))).toBe(
      false,
    )
  })

  it('todo job de ci.yml conserva la guarda anti-fork mientras USAR_RUNNER_PUBLICO no sea true', () => {
    for (const job of Object.values((leerWorkflow(RUTA_CI) as Workflow).jobs ?? {})) {
      expect(job.if, 'ci.yml: job sin guarda anti-fork').toContain(GUARDA_FORK)
      expect(job.if, 'ci.yml: job sin conmutación USAR_RUNNER_PUBLICO').toContain(
        'vars.USAR_RUNNER_PUBLICO',
      )
    }
  })

  it('el gauntlet incluye la auditoría de licencias', () => {
    const paquete = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8')) as {
      scripts: Record<string, string>
    }
    expect(paquete.scripts.gauntlet).toContain('npm run check:licencias')
  })
})

// app-datamaq#129: un tag se puede mover; el SHA no.
describe('acciones de terceros fijadas por SHA (#129)', () => {
  it('todo `uses:` apunta a un commit completo, con la versión en un comentario', () => {
    const dir = resolve(process.cwd(), '.github')
    const usos = readdirSync(dir, { recursive: true, encoding: 'utf-8' })
      .filter((archivo) => archivo.endsWith('.yml'))
      .flatMap((archivo) => readFileSync(resolve(dir, archivo), 'utf-8').split('\n'))
      .filter((linea) => /^\s*(-\s+)?uses:/.test(linea))
      // Acciones y workflows de este mismo repo: van en el commit, no se fijan por SHA.
      .filter((linea) => !/uses: \.\/\.github\//.test(linea))
    expect(usos.length).toBeGreaterThan(0)
    for (const uso of usos) {
      expect(uso).toMatch(/uses: [\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/)
    }
  })
})
