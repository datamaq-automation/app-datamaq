import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/telemetry')>()),
  listarPlantas: vi.fn(),
}))
vi.mock('@/app/views/FacturasPage.vue', () => ({ default: { template: '<div />' } }))

import { router } from '@/app/router'
import { listarPlantas } from '@/core/services/telemetry'
import type { Planta } from '@/core/types/planta'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const plantasMock = vi.mocked(listarPlantas)
const UUID_PLANTA_ALFA = '00000000-0000-4000-8000-0000000000a1'
const plantaAlfa: Planta = {
  id: UUID_PLANTA_ALFA,
  organizacion_id: 'org-1',
  nombre: 'Planta Alfa',
  slug: 'planta-alfa',
  direccion: null,
  latitud: null,
  longitud: null,
  creado_en: '2026-01-01T00:00:00Z',
  actualizado_en: '2026-01-01T00:00:00Z',
}

describe('app/router — entrada en frío por slug de planta', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    plantasMock.mockReset()
    await router.push('/login')
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
  })

  it('espera al catálogo de plantas antes de entrar por slug (T1)', async () => {
    plantasMock.mockResolvedValue([plantaAlfa])
    await router.push('/plantas/planta-alfa/facturas')

    expect(plantasMock).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.name).toBe('facturas')
    expect(useDispositivosStore().plantaPorSlugOId('planta-alfa')?.id).toBe(UUID_PLANTA_ALFA)
  })

  it('con UUID en la ruta no espera al catálogo (T2)', async () => {
    await router.push(`/plantas/${UUID_PLANTA_ALFA}/facturas`)

    expect(plantasMock).not.toHaveBeenCalled()
    expect(router.currentRoute.value.name).toBe('facturas')
  })

  it('con el catálogo ya cargado no vuelve a pedir plantas (T3)', async () => {
    plantasMock.mockResolvedValue([plantaAlfa])
    await router.push('/plantas/planta-alfa/facturas')
    await router.push('/plantas/planta-alfa/unifilar')

    expect(plantasMock).toHaveBeenCalledTimes(1)
  })

  it('si falla la carga de plantas, la navegación sigue (T4)', async () => {
    plantasMock.mockRejectedValue(new Error('fallo'))
    await router.push('/plantas/planta-alfa/facturas')

    expect(router.currentRoute.value.name).toBe('facturas')
    expect(useDispositivosStore().plantasCargadas).toBe(true)
  })
})
