import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { restaurarSesion } from '@/features/auth/services/restaurarSesion'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { USUARIO_STORAGE_KEY } from '@/shared/config/constants'

const getMock = vi.hoisted(() => vi.fn())

vi.mock('@/core/http/client', () => ({
  httpClient: { get: getMock },
}))

describe('features/auth/services/restaurarSesion', () => {
  let pinia: ReturnType<typeof createPinia>

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    sessionStorage.clear()
    getMock.mockReset()
  })

  it('restaura sesión con usuario persistido cuando el probe responde 200', async () => {
    getMock.mockResolvedValue({ data: [] })
    sessionStorage.setItem(USUARIO_STORAGE_KEY, 'operador@planta.local')

    await restaurarSesion(pinia)

    expect(getMock).toHaveBeenCalledWith('/api/planes')
    expect(useAuthStore(pinia).usuario).toBe('operador@planta.local')
    expect(useAuthStore(pinia).estaAutenticado).toBe(true)
  })

  it('no restaura sesión cuando el probe rechaza (401)', async () => {
    getMock.mockRejectedValue(new Error('401'))

    await restaurarSesion(pinia)

    expect(useAuthStore(pinia).estaAutenticado).toBe(false)
  })

  it('no restaura sesión sin usuario persistido', async () => {
    getMock.mockResolvedValue({ data: [] })

    await restaurarSesion(pinia)

    expect(useAuthStore(pinia).estaAutenticado).toBe(false)
  })
})
