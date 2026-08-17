import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'

const pushMock = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}))

describe('features/auth/composables/useLogin', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    pushMock.mockReset()
    vi.useFakeTimers()
  })

  it('inicia sesión con credenciales válidas y navega', async () => {
    const { iniciarSesion } = useLogin()
    const promesa = iniciarSesion({ usuario: 'operador', contrasena: '1234' })
    await vi.advanceTimersByTimeAsync(200)
    await expect(promesa).resolves.toBe(true)
    expect(useAuthStore().usuario).toBe('operador')
    expect(pushMock).toHaveBeenCalledWith('/')
  })

  it('rechaza credenciales vacías y no navega', async () => {
    const { error, iniciarSesion } = useLogin()
    const promesa = iniciarSesion({ usuario: '', contrasena: '1234' })
    await vi.advanceTimersByTimeAsync(200)
    await expect(promesa).resolves.toBe(false)
    expect(error.value).toBeTruthy()
    expect(pushMock).not.toHaveBeenCalled()
    expect(useAuthStore().estaAutenticado).toBe(false)
  })

  it('cierra sesión y navega a login', async () => {
    const auth = useAuthStore()
    auth.iniciarSesion('operador')
    const { cerrarSesion } = useLogin()
    await cerrarSesion()
    expect(auth.estaAutenticado).toBe(false)
    expect(pushMock).toHaveBeenCalledWith('/login')
  })
})
