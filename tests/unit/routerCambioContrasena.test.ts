import { afterEach, describe, expect, it, vi } from 'vitest'

async function cargarRouter() {
  vi.resetModules()
  const { router } = await import('@/app/router')
  return router
}

describe('app/router — flag VITE_FEATURE_CAMBIO_CONTRASENA', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('no registra /perfil/cambiar-contrasena por defecto (backend aún con stubs)', async () => {
    vi.stubEnv('VITE_FEATURE_CAMBIO_CONTRASENA', '')
    const router = await cargarRouter()
    expect(router.hasRoute('cambiar-contrasena')).toBe(false)
    expect(router.resolve('/perfil/cambiar-contrasena').name).toBeUndefined()
  })

  it('no registra la ruta si el flag es distinto de "true"', async () => {
    vi.stubEnv('VITE_FEATURE_CAMBIO_CONTRASENA', 'false')
    const router = await cargarRouter()
    expect(router.hasRoute('cambiar-contrasena')).toBe(false)
  })

  it('registra la ruta autenticada cuando el flag es "true"', async () => {
    vi.stubEnv('VITE_FEATURE_CAMBIO_CONTRASENA', 'true')
    const router = await cargarRouter()
    expect(router.hasRoute('cambiar-contrasena')).toBe(true)
    const resuelta = router.resolve('/perfil/cambiar-contrasena')
    expect(resuelta.name).toBe('cambiar-contrasena')
    expect(resuelta.meta.requiresAuth).toBe(true)
  })
})
