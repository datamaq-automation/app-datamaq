import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/telemetry')>()),
  listarPlantas: vi.fn().mockResolvedValue([]),
}))
vi.mock('@/app/views/FacturasPage.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/app/views/AsistenciaPage.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/app/views/UnifilarPage.vue', () => ({ default: { template: '<div />' } }))

import { construirEnlacesNav } from '@/app/navegacionApp'
import { router } from '@/app/router'
import { vistaDeRol } from '@/app/vistasPorRol'
import type { RolUsuario } from '@/core/types/auth'
import { MeResponseSchema } from '@/core/schemas/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'

const PLANTA = '/plantas/00000000-0000-4000-8000-0000000000a1'
const etiquetas = (rol: RolUsuario | null) =>
  construirEnlacesNav('p1', null, vistaDeRol(rol)).map((e) => e.etiqueta)

describe('vistas por rol', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubEnv('VITE_FEATURE_VISTAS_POR_ROL', 'true')
  })
  afterEach(() => vi.unstubAllEnvs())

  it.each([
    [
      'operador',
      'Técnico de mantenimiento',
      ['Dashboard', 'Unifilar', 'Máquinas', 'Dispositivos', 'Asistencia técnica'],
    ],
    ['admin', 'Gerente o dueño', ['Resumen', 'Facturas', 'Desglose', 'Asistencia técnica']],
  ] as const)('%s se muestra como «%s» con su menú', (rol, nombre, menu) => {
    expect(vistaDeRol(rol)?.nombre).toBe(nombre)
    expect(etiquetas(rol)).toEqual(menu)
  })

  it('DataMaq llega a todo desde el menú', () => {
    expect(vistaDeRol('superadmin')?.nombre).toBe('DataMaq')
    expect(etiquetas('superadmin')).toEqual(
      expect.arrayContaining([
        'Plantas',
        'Dashboard',
        'Facturas',
        'Unifilar',
        'Asistencia técnica',
      ]),
    )
  })

  it('un rol desconocido recibe la vista más restringida', () => {
    expect(vistaDeRol(null)).toBe(vistaDeRol('operador'))
  })

  it('con la variable apagada todos ven el menú completo, como hasta ahora', () => {
    vi.stubEnv('VITE_FEATURE_VISTAS_POR_ROL', '')
    expect(vistaDeRol('operador')).toBeNull()
    expect(etiquetas('operador')).toContain('Facturas')
  })

  it.each([
    ['operador', `${PLANTA}/facturas`, false],
    ['operador', '/asistencia', true],
    ['operador', `${PLANTA}/unifilar`, true],
    ['admin', `${PLANTA}/facturas`, true],
    ['admin', `${PLANTA}/unifilar`, true],
    ['superadmin', `${PLANTA}/facturas`, true],
  ] as const)('%s por URL a %s: entra = %s', async (rol, ruta, entra) => {
    useAuthStore().restaurarSesion({ usuario: 'u', rol })
    await router.push('/perfil')
    await router.push(ruta)
    expect(router.currentRoute.value.path === ruta).toBe(entra)
  })

  it('con la variable apagada el operador sigue entrando a Facturas', async () => {
    vi.stubEnv('VITE_FEATURE_VISTAS_POR_ROL', '')
    useAuthStore().restaurarSesion({ usuario: 'u', rol: 'operador' })
    await router.push(`${PLANTA}/facturas`)
    expect(router.currentRoute.value.name).toBe('facturas')
  })

  it('con la variable apagada el gerente entra, abre Facturas y puede escribir', async () => {
    vi.stubEnv('VITE_FEATURE_VISTAS_POR_ROL', '')
    const auth = useAuthStore()
    auth.restaurarSesion(MeResponseSchema.parse({ usuario: 'g', rol: 'admin' }))
    expect(auth.estaAutenticado).toBe(true)
    expect(auth.puedeEscribir).toBe(true)
    expect(etiquetas('admin')).toEqual(etiquetas('operador'))
    await router.push(`${PLANTA}/facturas`)
    expect(router.currentRoute.value.name).toBe('facturas')
  })
})
