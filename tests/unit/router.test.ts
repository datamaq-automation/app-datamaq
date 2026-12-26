import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent } from 'vue'

import { router } from '@/app/router'
import { useAuthStore } from '@/features/auth/stores/authStore'

router.addRoute({
  path: '/solo-superadmin',
  name: 'solo-superadmin',
  component: defineComponent({}),
  meta: { requiresAuth: true, requiereRol: ['superadmin'] },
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

  it('las rutas con planta exigen sesión', async () => {
    await router.push('/plantas/p1/dispositivos/d1')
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

  it('operador entra al dashboard y a /dispositivos sin que el guard lo expulse', async () => {
    useAuthStore().restaurarSesion({ usuario: 'lector', rol: 'operador' })
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('dashboard')
    await router.push('/dispositivos')
    expect(router.currentRoute.value.name).toBe('dispositivos')
  })

  it('redirige a dashboard si la ruta exige rol superadmin y la sesión es operador', async () => {
    useAuthStore().restaurarSesion({ usuario: 'lector', rol: 'operador' })
    await router.push('/solo-superadmin')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('con aviso de rol retirado pendiente, la navegación termina en login con el aviso (una vez)', async () => {
    const auth = useAuthStore()
    auth.marcarAvisoCierre()
    await router.push('/perfil')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.aviso).toBe('rol_retirado')
    expect(auth.avisoCierre).toBeNull()
  })

  it('con aviso de sesion_expirada pendiente, la navegación termina en login con aviso=sesion_expirada', async () => {
    const auth = useAuthStore()
    auth.marcarAvisoCierre('sesion_expirada')
    await router.push('/perfil')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.aviso).toBe('sesion_expirada')
    expect(auth.avisoCierre).toBeNull()
  })

  it('redirige a login si no hay sesión en /perfil', async () => {
    await router.push('/perfil')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('permite /perfil con sesión vigente (cualquier rol)', async () => {
    useAuthStore().restaurarSesion({ usuario: 'operador1', rol: 'operador' })
    await router.push('/perfil')
    expect(router.currentRoute.value.name).toBe('perfil')
  })

  it('permite las entradas /cargas, /unifilar y /maquinas con sesión vigente; /layout redirige a /unifilar', async () => {
    useAuthStore().restaurarSesion({ usuario: 'operador', rol: 'operador' })
    await router.push('/cargas')
    expect(router.currentRoute.value.name).toBe('cargas-entrada-legacy')

    await router.push('/maquinas')
    expect(router.currentRoute.value.name).toBe('maquinas-entrada')

    await router.push('/unifilar')
    expect(router.currentRoute.value.name).toBe('unifilar-entrada')

    await router.push('/layout')
    expect(router.currentRoute.value.name).toBe('unifilar-entrada')
    expect(router.currentRoute.value.path).toBe('/unifilar')
  })

  it('resuelve las rutas con planta en el path y sus parámetros', async () => {
    useAuthStore().restaurarSesion({ usuario: 'operador', rol: 'operador' })
    const casos: [string, string, Record<string, string>][] = [
      ['/plantas/p1', 'planta', { plantaId: 'p1' }],
      [
        '/plantas/p1/dispositivos/d1',
        'dashboard-dispositivo',
        { plantaId: 'p1', dispositivoId: 'd1' },
      ],
      ['/plantas/p1/nodos/n1', 'dashboard-nodo', { plantaId: 'p1', nodoId: 'n1' }],
      ['/plantas/p1/analisis-cargas', 'cargas-planta-analisis', { plantaId: 'p1' }],
      [
        '/plantas/p1/dispositivos/d1/analisis-cargas',
        'cargas-dispositivo-analisis',
        { plantaId: 'p1', dispositivoId: 'd1' },
      ],
      ['/plantas/p1/maquinas', 'maquinas-planta', { plantaId: 'p1' }],
      ['/plantas/p1/unifilar', 'unifilar', { plantaId: 'p1' }],
    ]
    for (const [ruta, nombre, params] of casos) {
      await router.push(ruta)
      expect(router.currentRoute.value.name).toBe(nombre)
      expect(router.currentRoute.value.params).toEqual(params)
    }
  }, 10000)

  it('redirige login a dashboard con sesión vigente', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    await router.push('/login')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('redirige a dashboard si la ruta exige rol superadmin y la sesión es operador', async () => {
    useAuthStore().restaurarSesion({ usuario: 'operador', rol: 'operador' })
    await router.push('/solo-superadmin')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('redirige a dashboard si la ruta exige rol superadmin y el rol es null', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    await router.push('/solo-superadmin')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('permite ruta con rol superadmin cuando la sesión es superadmin', async () => {
    useAuthStore().restaurarSesion({ usuario: 'superadmin', rol: 'superadmin' })
    await router.push('/solo-superadmin')
    expect(router.currentRoute.value.name).toBe('solo-superadmin')
  })

  it.each(['/asistente', '/soporte'])(
    '%s sigue funcionando: lleva a la asistencia',
    async (vieja) => {
      useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
      await router.push(vieja)
      expect(router.currentRoute.value.name).toBe('asistencia')
    },
  )

  it('la dirección anterior del chat lleva a la asistencia con la planta y el equipo', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    await router.push('/asistencia/conversacion?planta_id=p1&dispositivo_id=d1')
    expect(router.currentRoute.value.fullPath).toBe('/asistencia?planta=p1&dispositivo=d1')
  })

  it('el enlace del correo, sin sesión, recuerda el caso para después del login', async () => {
    await router.push('/asistencia/casos/caso-1')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/asistencia/casos/caso-1')
  })

  it('redirige /oauth/authorize a login preservando todos los query parameters de OAuth cuando no hay sesión', async () => {
    const oauthUrl =
      '/oauth/authorize?client_id=claude-ai&redirect_uri=https%3A%2F%2Fclaude.ai%2Fapi%2Fmcp%2Foauth%2Fcallback&state=xyz&code_challenge=abc&code_challenge_method=S256&scope=read%3Atelemetria'
    await router.push(oauthUrl)

    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe(oauthUrl)
  })

  it('permite /oauth/authorize con sesión vigente', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const oauthUrl =
      '/oauth/authorize?client_id=claude-ai&redirect_uri=https%3A%2F%2Fclaude.ai%2Fapi%2Fmcp%2Foauth%2Fcallback&state=xyz&code_challenge=abc&code_challenge_method=S256&scope=read%3Atelemetria'
    await router.push(oauthUrl)

    expect(router.currentRoute.value.name).toBe('oauth-authorize')
    expect(router.currentRoute.value.path).toBe('/oauth/authorize')
    expect(router.currentRoute.value.query.client_id).toBe('claude-ai')
  })

  it.each(['//otro-sitio.test', '/\\otro-sitio.test', 'https://otro-sitio.test'])(
    'con sesión, /login ignora un redirect a otro sitio: %s',
    async (redirect) => {
      useAuthStore().restaurarSesion({ usuario: 'u', rol: 'operador' })
      await router.push('/dispositivos')
      await router.push({ name: 'login', query: { redirect } })
      expect(router.currentRoute.value.name).toBe('dashboard')
    },
  )

  it('redirige a redirect query al visitar /login con sesión ya iniciada', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const destino = '/oauth/authorize?client_id=claude-ai'
    await router.push({ path: '/login', query: { redirect: destino } })

    expect(router.currentRoute.value.name).toBe('oauth-authorize')
    expect(router.currentRoute.value.path).toBe('/oauth/authorize')
    expect(router.currentRoute.value.query.client_id).toBe('claude-ai')
  })
})
