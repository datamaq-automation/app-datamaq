import { readdirSync, readFileSync } from 'node:fs'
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

// Política: decisions/2026-11-21_ci-en-runner-autoalojado.md (repo padre).
describe('política de CI en runner autoalojado (decisions/2026-11-21_ci-en-runner-autoalojado.md)', () => {
  it('el job gauntlet de ci.yml corre en el runner autoalojado datamaq-ci', () => {
    const workflow = leerWorkflow(RUTA_CI) as { jobs?: { gauntlet?: { 'runs-on'?: unknown } } }
    expect(
      workflow.jobs?.gauntlet?.['runs-on'],
      'ci.yml no tiene runs-on en el job gauntlet',
    ).toEqual(['self-hosted', 'linux', 'datamaq-ci'])
  })
})

const RUTA_REVIEW = resolve(process.cwd(), '.github/workflows/claude-code-review.yml')
const RUTA_CLAUDE = resolve(process.cwd(), '.github/workflows/claude.yml')
const RUNNER_PROPIO = ['self-hosted', 'linux', 'datamaq-ci']
const GUARDA_FORK = 'github.event.pull_request.head.repo.full_name == github.repository'

interface Job {
  'runs-on'?: unknown
  if?: string
  steps?: Array<{ name?: string; uses?: string; run?: string }>
}
interface Workflow {
  on?: Record<string, { branches?: string[] } | null>
  jobs?: Record<string, Job>
}

// Política: decisions/2026-11-27_ci-obligatorio-en-develop-y-gate-de-merge.md (CI-2) y
// decisions/2026-11-28_ci-app-datamaq-runner-propio-y-guarda-forks.md (repo padre).
describe('CI-2 y runner propio con guarda anti-fork (#93)', () => {
  it('ci.yml corre en PR hacia develop y hacia main', () => {
    const workflow = leerWorkflow(RUTA_CI) as Workflow
    expect(workflow.on?.pull_request?.branches).toEqual(['develop', 'main'])
  })

  it('ci.yml no sube artefactos ni escribe el archivo de detección (cuota de la cuenta)', () => {
    const pasos = (leerWorkflow(RUTA_CI) as Workflow).jobs?.gauntlet?.steps ?? []
    expect(pasos.some((paso) => paso.uses?.startsWith('actions/upload-artifact'))).toBe(false)
    expect(pasos.some((paso) => paso.run?.includes('ci-deteccion'))).toBe(false)
  })

  it('los workflows de Claude corren en el runner propio datamaq-ci', () => {
    for (const ruta of [RUTA_REVIEW, RUTA_CLAUDE]) {
      const jobs = Object.values((leerWorkflow(ruta) as Workflow).jobs ?? {})
      expect(jobs.length, `${ruta} sin jobs`).toBeGreaterThan(0)
      for (const job of jobs) expect(job['runs-on'], ruta).toEqual(RUNNER_PROPIO)
    }
  })

  it('todo job del runner propio disparado por PR tiene la guarda anti-fork', () => {
    for (const ruta of [RUTA_CI, RUTA_REVIEW]) {
      for (const job of Object.values((leerWorkflow(ruta) as Workflow).jobs ?? {})) {
        expect(job.if, `${ruta}: job sin guarda anti-fork`).toContain(GUARDA_FORK)
      }
    }
  })

  it('claude.yml solo corre para OWNER, MEMBER o COLLABORATOR y sin forks', () => {
    const job = Object.values((leerWorkflow(RUTA_CLAUDE) as Workflow).jobs ?? {})[0]
    for (const rol of ['OWNER', 'MEMBER', 'COLLABORATOR']) expect(job?.if).toContain(rol)
    expect(job?.if).toContain('author_association')
    expect(job?.if).toContain(GUARDA_FORK)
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
    const dir = resolve(process.cwd(), '.github/workflows')
    const usos = readdirSync(dir).flatMap((archivo) =>
      readFileSync(resolve(dir, archivo), 'utf-8')
        .split('\n')
        .filter((linea) => /^\s*(-\s+)?uses:/.test(linea)),
    )
    expect(usos.length).toBeGreaterThan(0)
    for (const uso of usos) {
      expect(uso).toMatch(/uses: [\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/)
    }
  })
})
