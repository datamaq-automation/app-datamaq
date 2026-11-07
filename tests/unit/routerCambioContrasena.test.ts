import { afterEach, describe, expect, it, vi } from 'vitest'

async function cargarRouter() {
  vi.resetModules()
  const { router } = await import('@/app/router')
  return router
}

describe('app/router — ruta de cambio de contraseña (issue #48, sin flag)', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('registra la ruta autenticada sin ninguna variable de entorno', async () => {
    vi.stubEnv('VITE_FEATURE_CAMBIO_CONTRASENA', '')
    const router = await cargarRouter()
    expect(router.hasRoute('cambiar-contrasena')).toBe(true)
    const resuelta = router.resolve('/perfil/cambiar-contrasena')
    expect(resuelta.name).toBe('cambiar-contrasena')
    expect(resuelta.meta.requiresAuth).toBe(true)
  })

  it('sigue registrada aunque una variable heredada diga "false" (el flag ya no existe)', async () => {
    vi.stubEnv('VITE_FEATURE_CAMBIO_CONTRASENA', 'false')
    const router = await cargarRouter()
    expect(router.hasRoute('cambiar-contrasena')).toBe(true)
  })
})
