import { readFileSync } from 'node:fs'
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
