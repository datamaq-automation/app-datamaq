import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent } from 'vue'

import { router } from '@/app/router'
import { useAuthStore } from '@/features/auth/stores/authStore'

router.addRoute({
  path: '/solo-admin',
  name: 'solo-admin',
  component: defineComponent({}),
  meta: { requiresAuth: true, requiereRol: ['admin'] },
})

describe('app/router — guarda de sesión', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('redirige a login si no hay sesión en ruta protegida', async () => {
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('redirige a login si no hay sesión en /dispositivos', async () => {
    await router.push('/dispositivos')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('redirige a login si no hay sesión en /cargas', async () => {
    await router.push('/cargas')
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

  it('permite /dispositivos con sesión vigente (cualquier rol)', async () => {
    useAuthStore().restaurarSesion({ usuario: 'operador', rol: 'operador' })
    await router.push('/dispositivos')
    expect(router.currentRoute.value.name).toBe('dispositivos')
  })

  it('redirige a login si no hay sesión en /perfil', async () => {
    await router.push('/perfil')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('permite /perfil con sesión vigente (cualquier rol)', async () => {
    useAuthStore().restaurarSesion({ usuario: 'invitado', rol: 'invitado' })
    await router.push('/perfil')
    expect(router.currentRoute.value.name).toBe('perfil')
  })

  it('permite /unifilar y /maquinas con sesión vigente (cualquier rol); /layout redirige a /unifilar', async () => {
    useAuthStore().restaurarSesion({ usuario: 'operador', rol: 'operador' })
    await router.push('/cargas')
    expect(router.currentRoute.value.name).toBe('cargas')

    await router.push('/maquinas')
    expect(router.currentRoute.value.name).toBe('maquinas')

    await router.push('/unifilar')
    expect(router.currentRoute.value.name).toBe('unifilar')

    await router.push('/layout')
    expect(router.currentRoute.value.name).toBe('unifilar')
    expect(router.currentRoute.value.path).toBe('/unifilar')
  })

  it('redirige login a dashboard con sesión vigente', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    await router.push('/login')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('redirige a dashboard si la ruta exige rol admin y la sesión es operador', async () => {
    useAuthStore().restaurarSesion({ usuario: 'operador', rol: 'operador' })
    await router.push('/solo-admin')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('redirige a dashboard si la ruta exige rol admin y el rol es null', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    await router.push('/solo-admin')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('permite ruta con rol admin cuando la sesión es admin', async () => {
    useAuthStore().restaurarSesion({ usuario: 'admin', rol: 'admin' })
    await router.push('/solo-admin')
    expect(router.currentRoute.value.name).toBe('solo-admin')
  })
})
