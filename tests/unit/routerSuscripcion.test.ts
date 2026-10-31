import { afterEach, describe, expect, it, vi } from 'vitest'

// La ruta se registra al evaluar el módulo del router: cada caso reimporta con el flag fijado.
async function cargarRouter(valorFlag: string | undefined) {
  vi.resetModules()
  if (valorFlag === undefined) vi.stubEnv('VITE_FEATURE_SUSCRIPCION', '')
  else vi.stubEnv('VITE_FEATURE_SUSCRIPCION', valorFlag)
  const modulo = await import('@/app/router')
  return modulo.router
}

describe('app/router — ruta /suscripcion detrás de VITE_FEATURE_SUSCRIPCION (#100)', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('con el flag apagado, la ruta suscripcion no está registrada', async () => {
    const router = await cargarRouter('false')
    expect(router.hasRoute('suscripcion')).toBe(false)
  })

  it('con la variable vacía, la ruta suscripcion no está registrada', async () => {
    const router = await cargarRouter(undefined)
    expect(router.hasRoute('suscripcion')).toBe(false)
  })

  it('con el flag encendido, la ruta suscripcion existe', async () => {
    const router = await cargarRouter('true')
    expect(router.hasRoute('suscripcion')).toBe(true)
  })

  it('con el flag encendido, un admin no cooperativa llega a /suscripcion', async () => {
    const router = await cargarRouter('true')
    const { createPinia, setActivePinia } = await import('pinia')
    const { useAuthStore } = await import('@/features/auth/stores/authStore')
    setActivePinia(createPinia())
    useAuthStore().restaurarSesion({ usuario: 'admin', rol: 'admin', es_cooperativa: false })
    await router.push('/suscripcion')
    expect(router.currentRoute.value.name).toBe('suscripcion')
  })
})
