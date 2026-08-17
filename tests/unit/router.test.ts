import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { router } from '@/app/router'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('app/router — guard de autenticación', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('redirige a login si no hay sesión', async () => {
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('permite login sin sesión', async () => {
    await router.push('/login')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('redirige rutas desconocidas a dashboard y luego a login', async () => {
    await router.push('/ruta-inexistente')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('redirige login a dashboard con sesión activa', async () => {
    useAuthStore().iniciarSesion('operador')
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('dashboard')
    await router.push('/login')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })
})
