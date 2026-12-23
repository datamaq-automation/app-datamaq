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

const RUTA_STAGING = resolve(process.cwd(), '.github/workflows/desplegar-staging.yml')
const RUTA_PAQUETE = resolve(process.cwd(), '.github/workflows/desplegar-paquete.yml')

interface Despliegue {
  on?: Record<string, unknown>
  permissions?: Record<string, string>
  jobs?: Record<
    string,
    {
      needs?: string
      environment?: string
      with?: Record<string, string>
      steps?: Array<{ name?: string; if?: string; run?: string }>
    }
  >
}

// Un merge no despliega: siempre a mano y con aprobación del dueño en el environment.
describe('política de deploy manual', () => {
  it.each([
    ['producción', RUTA_DEPLOY, 'main', 'production'],
    ['staging', RUTA_STAGING, 'develop', 'staging'],
  ])('%s sale solo a mano y desde su rama', (_nombre, ruta, rama, entorno) => {
    const workflow = leerWorkflow(ruta) as Despliegue
    expect(Object.keys(workflow.on ?? {})).toEqual(['workflow_dispatch'])
    expect(workflow.permissions).toEqual({ contents: 'read' })

    const guard = workflow.jobs?.gate?.steps?.[0]
    expect(guard?.name).toBe(`Verificar que el deploy sea desde ${rama}`)
    expect(guard?.if).toBe(`github.ref != 'refs/heads/${rama}'`)
    expect(guard?.run).toContain('exit 1')

    expect(workflow.jobs?.desplegar?.needs).toBe('gate')
    expect(workflow.jobs?.desplegar?.with).toMatchObject({ rama, entorno })
  })

  it('el despliegue común no se dispara solo, usa el environment y no recompila', () => {
    const workflow = leerWorkflow(RUTA_PAQUETE) as Despliegue
    expect(Object.keys(workflow.on ?? {})).toEqual(['workflow_call'])
    expect(workflow.jobs?.desplegar?.environment).toBe('${{ inputs.entorno }}')

    const pasos = workflow.jobs?.desplegar?.steps ?? []
    const nombres = pasos.map((paso) => paso.name)
    expect(nombres.indexOf('Comprobar que el directorio es el del sitio')).toBeLessThan(
      nombres.indexOf('Publicar'),
    )
    expect(pasos.find((paso) => paso.name === 'Borrar la clave')?.if).toBe('always()')
    expect(pasos.map((paso) => paso.run ?? '').join('\n')).not.toMatch(/npm |vite build/)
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
