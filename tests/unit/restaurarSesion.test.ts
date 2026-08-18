import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { restaurarSesion } from '@/features/auth/services/restaurarSesion'
import { useAuthStore } from '@/features/auth/stores/authStore'

const obtenerUsuarioActualMock = vi.hoisted(() => vi.fn())

vi.mock('@/core/services/auth', () => ({
  obtenerUsuarioActual: obtenerUsuarioActualMock,
}))

describe('features/auth/services/restaurarSesion', () => {
  let pinia: ReturnType<typeof createPinia>

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    obtenerUsuarioActualMock.mockReset()
  })

  it('restaura sesión con usuario y rol cuando /me responde 200', async () => {
    obtenerUsuarioActualMock.mockResolvedValue({
      usuario: 'operador@planta.local',
      rol: 'operador',
    })

    await restaurarSesion(pinia)

    expect(obtenerUsuarioActualMock).toHaveBeenCalledOnce()
    expect(useAuthStore(pinia).usuario).toBe('operador@planta.local')
    expect(useAuthStore(pinia).rol).toBe('operador')
    expect(useAuthStore(pinia).estaAutenticado).toBe(true)
  })

  it('restaura sesión con rol admin', async () => {
    obtenerUsuarioActualMock.mockResolvedValue({ usuario: 'admin', rol: 'admin' })

    await restaurarSesion(pinia)

    expect(useAuthStore(pinia).rol).toBe('admin')
  })

  it('queda anónima cuando /me rechaza (401)', async () => {
    obtenerUsuarioActualMock.mockRejectedValue(new Error('401'))

    await restaurarSesion(pinia)

    expect(useAuthStore(pinia).estaAutenticado).toBe(false)
    expect(useAuthStore(pinia).usuario).toBeNull()
  })

  it('loguea auth:restauracion:anonimo cuando /me rechaza', async () => {
    obtenerUsuarioActualMock.mockRejectedValue(new Error('401'))
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})

    await restaurarSesion(pinia)

    expect(infoSpy).toHaveBeenCalledWith('[datamaq]', 'auth:restauracion:anonimo', {})
    infoSpy.mockRestore()
  })
})
