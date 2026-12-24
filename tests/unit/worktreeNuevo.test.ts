import { execFile, execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PUERTOS_POR_DEFECTO, resolverPuertos } from '../../scripts/puertos.mjs'

const SCRIPT = resolve(process.cwd(), 'scripts/worktree-nuevo.sh')
const PUERTOS = resolve(process.cwd(), 'scripts/puertos.mjs')

let base: string
let repo: string

/** Sin las variables GIT_* que hereda la suite cuando corre desde el hook pre-push. */
function entorno(npm = 'con-hook'): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/.test(k)))
  return { ...env, PATH: `${join(base, npm)}:${process.env.PATH}`, WORKTREE_SIN_FETCH: '1' }
}

function git(...args: string[]): string {
  return execFileSync('git', args, { cwd: repo, encoding: 'utf8', env: entorno(), stdio: 'pipe' })
}

function npmFalso(nombre: string, cuerpo: string): void {
  mkdirSync(join(base, nombre))
  writeFileSync(join(base, nombre, 'npm'), `#!/bin/sh\n${cuerpo}\n`)
  chmodSync(join(base, nombre, 'npm'), 0o755)
}

function crear(rama: string, npm?: string) {
  return spawnSync(SCRIPT, [rama], { cwd: repo, encoding: 'utf8', env: entorno(npm) })
}

const carpeta = (nombre: string): string => join(base, 'worktrees', `app-${nombre}`)

beforeEach(() => {
  base = realpathSync(mkdtempSync(join(tmpdir(), 'worktree-')))
  repo = join(base, 'app-datamaq')
  mkdirSync(join(repo, '.husky'), { recursive: true })
  mkdirSync(join(repo, 'scripts'))
  writeFileSync(join(repo, '.husky/pre-push'), 'exit 0\n')
  writeFileSync(join(repo, 'scripts/puertos.mjs'), '')
  npmFalso(
    'con-hook',
    'mkdir -p .husky/_ && echo "#!/bin/sh" > .husky/_/pre-push && chmod +x .husky/_/pre-push',
  )
  npmFalso('sin-hook', 'exit 0')
  git('init', '-q', '-b', 'develop')
  git('config', 'core.hooksPath', '.husky/_')
  git('add', '.')
  git('-c', 'user.name=t', '-c', 'user.email=t@t.invalid', 'commit', '-qm', 'base', '--no-verify')
  git('update-ref', 'refs/remotes/origin/develop', 'HEAD')
})

describe('scripts/worktree-nuevo.sh', { timeout: 30_000 }, () => {
  it('deja el worktree con el hook de push y puertos que nadie más usa', () => {
    const a = crear('fix/uno')
    expect(a.stderr + a.stdout).toContain('Worktree listo')
    expect(a.status).toBe(0)
    expect(crear('fix/dos').status).toBe(0)

    const usados = [repo, carpeta('uno'), carpeta('dos')]
      .map((dir) => resolverPuertos(dir))
      .flatMap((p) => [p.app, p.roles])
    expect(usados.slice(0, 2)).toEqual([PUERTOS_POR_DEFECTO.app, PUERTOS_POR_DEFECTO.roles])
    expect(new Set(usados).size).toBe(6)
  })

  it('falla si el hook de push no quedó instalado', () => {
    const r = crear('fix/uno', 'sin-hook')
    expect(r.status).not.toBe(0)
    expect(r.stderr).toContain('hook de push')
    expect(r.stdout).not.toContain('Worktree listo')
  })

  it('no acepta main ni develop, ni pisa una carpeta que ya existe', () => {
    expect(crear('main').status).not.toBe(0)
    expect(crear('develop').status).not.toBe(0)
    mkdirSync(carpeta('uno'), { recursive: true })
    expect(crear('fix/uno').stderr).toContain('ya existe')
    expect(existsSync(join(carpeta('uno'), 'scripts'))).toBe(false)
  })

  it('saltea un puerto que ya ocupa otro programa', async () => {
    const libre = Number(elegirPuerto())
    const servidor = createServer()
    await new Promise<void>((ok) => servidor.listen(libre, '127.0.0.1', ok))
    try {
      const elegido = await elegirSinBloquear()
      expect(Number(elegido)).toBeGreaterThan(libre)
    } finally {
      servidor.close()
    }
  })
})

function elegirPuerto(): string {
  return execFileSync('node', [PUERTOS, 'elegir', repo], { encoding: 'utf8', env: entorno() })
}

/** El servidor de prueba vive en este proceso: una llamada síncrona no lo dejaría responder. */
function elegirSinBloquear(): Promise<string> {
  return new Promise((ok, mal) => {
    execFile('node', [PUERTOS, 'elegir', repo], { env: entorno() }, (error, salida) =>
      error ? mal(error) : ok(salida),
    )
  })
}

describe('playwright.config.ts en un worktree', { timeout: 30_000 }, () => {
  it('levanta sus propios servidores y nunca reutiliza el de otro', async () => {
    vi.stubEnv('PLAYWRIGHT_BASE_URL', undefined)
    vi.stubEnv('CI', undefined)
    vi.doMock('../../scripts/puertos.mjs', () => ({
      resolverPuertos: () => ({ app: 5193, roles: 5194, esWorktree: true }),
    }))
    vi.resetModules()
    const { default: config } = await import('../../playwright.config')
    const servidores = [config.webServer ?? []].flat()

    expect(config.use?.baseURL).toBe('http://localhost:5193')
    expect(servidores.map((s) => s.port)).toEqual([5193, 5194])
    for (const s of servidores) {
      expect(s.reuseExistingServer).toBe(false)
      expect(s.command).toContain(`--port ${s.port} --strictPort`)
    }
    vi.doUnmock('../../scripts/puertos.mjs')
    vi.unstubAllEnvs()
  })
})
