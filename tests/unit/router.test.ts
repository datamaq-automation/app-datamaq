import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { router } from '@/app/router'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('app/router — guarda de sesión', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('redirige a login si no hay sesión en ruta protegida', async () => {
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('permite login sin sesión', async () => {
    await router.push('/login')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('redirige rutas desconocidas a login', async () => {
    await router.push('/ruta-inexistente')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('redirige a login con sesión expirada', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2000-01-01T00:00:00Z' })
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('permite ruta protegida con sesión vigente', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('redirige login a dashboard con sesión vigente', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    await router.push('/login')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })
})
