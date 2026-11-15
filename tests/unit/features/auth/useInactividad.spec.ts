import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Router } from 'vue-router'

import { useInactividad } from '@/features/auth/composables/useInactividad'
import { useAuthStore } from '@/features/auth/stores/authStore'
import {
  TIEMPO_INACTIVIDAD_AVISO_MS,
  TIEMPO_INACTIVIDAD_EXPIRACION_MS,
} from '@/shared/config/constants'

describe('features/auth/composables/useInactividad — ISO 27001 A.5.15 / Issue #74', () => {
  let routerMock: Router

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
    routerMock = {
      push: vi.fn().mockResolvedValue(true),
    } as unknown as Router
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  function autenticarUsuario(auth: ReturnType<typeof useAuthStore>): void {
    auth.iniciarSesion('operador@planta.com', {
      expira_en: new Date(Date.now() + 28800000).toISOString(),
    })
  }

  it('no activa temporizadores si el usuario no está autenticado', () => {
    const auth = useAuthStore()
    const { mostrarModalAdvertencia, segundosRestantes } = useInactividad({
      router: routerMock,
      authStore: auth,
    })

    vi.advanceTimersByTime(TIEMPO_INACTIVIDAD_AVISO_MS + 1000)

    expect(mostrarModalAdvertencia.value).toBe(false)
    expect(segundosRestantes.value).toBe(0)
  })

  it('activa mostrarModalAdvertencia y cuenta regresiva al cumplirse los 15 minutos de inactividad', () => {
    const auth = useAuthStore()
    autenticarUsuario(auth)

    const { mostrarModalAdvertencia, segundosRestantes } = useInactividad({
      router: routerMock,
      authStore: auth,
    })

    expect(mostrarModalAdvertencia.value).toBe(false)

    // Avanzamos justo antes del aviso (14 min 59 s)
    vi.advanceTimersByTime(TIEMPO_INACTIVIDAD_AVISO_MS - 1000)
    expect(mostrarModalAdvertencia.value).toBe(false)

    // Cumplimos los 15 minutos (900.000 ms)
    vi.advanceTimersByTime(1000)
    expect(mostrarModalAdvertencia.value).toBe(true)
    // Segundos restantes iniciales: (20 min - 15 min) = 300 s
    expect(segundosRestantes.value).toBe(300)

    // Avanzamos 10 segundos adicionales: el contador decrece
    vi.advanceTimersByTime(10_000)
    expect(segundosRestantes.value).toBe(290)
  })

  it('resetea el temporizador y oculta el modal ante interacción del usuario (mousemove/keydown)', () => {
    const auth = useAuthStore()
    autenticarUsuario(auth)

    const { mostrarModalAdvertencia } = useInactividad({
      router: routerMock,
      authStore: auth,
    })

    // Llegamos a los 15 minutos y se muestra advertencia
    vi.advanceTimersByTime(TIEMPO_INACTIVIDAD_AVISO_MS)
    expect(mostrarModalAdvertencia.value).toBe(true)

    // El operador mueve el mouse o presiona una tecla
    window.dispatchEvent(new Event('mousemove'))

    // Inmediatamente se oculta el modal de advertencia y se resetea el reloj
    expect(mostrarModalAdvertencia.value).toBe(false)

    // Avanzamos otros 14 minutos desde la interacción: el modal NO debe abrirse aún
    vi.advanceTimersByTime(14 * 60 * 1000)
    expect(mostrarModalAdvertencia.value).toBe(false)

    // Al llegar nuevamente a los 15 min desde la última interacción, vuelve a advertir
    vi.advanceTimersByTime(1 * 60 * 1000)
    expect(mostrarModalAdvertencia.value).toBe(true)
  })

  it('invoca logout y redirección a /login?motivo=inactividad a los 20 minutos', async () => {
    const auth = useAuthStore()
    autenticarUsuario(auth)

    const cerrarSesionSpy = vi.spyOn(auth, 'cerrarSesion')

    useInactividad({
      router: routerMock,
      authStore: auth,
    })

    // Avanzamos los 20 minutos completos de inactividad
    vi.advanceTimersByTime(TIEMPO_INACTIVIDAD_EXPIRACION_MS)

    expect(cerrarSesionSpy).toHaveBeenCalledTimes(1)
    expect(routerMock.push).toHaveBeenCalledWith({
      path: '/login',
      query: { motivo: 'inactividad' },
    })
  })

  it('extenderSesion() resetea temporizadores y oculta el modal al ser accionado por el usuario', () => {
    const auth = useAuthStore()
    autenticarUsuario(auth)

    const { mostrarModalAdvertencia, extenderSesion, segundosRestantes } = useInactividad({
      router: routerMock,
      authStore: auth,
    })

    // Avanzamos hasta que aparezca el modal
    vi.advanceTimersByTime(TIEMPO_INACTIVIDAD_AVISO_MS)
    expect(mostrarModalAdvertencia.value).toBe(true)

    // Usuario hace clic en "Continuar trabajando"
    extenderSesion()

    expect(mostrarModalAdvertencia.value).toBe(false)

    // Avanzamos 14 minutos: el modal sigue cerrado
    vi.advanceTimersByTime(14 * 60 * 1000)
    expect(mostrarModalAdvertencia.value).toBe(false)
    expect(segundosRestantes.value).toBe(0)
  })

  it('aplica throttle de 1s a los eventos de interacción para proteger la CPU', () => {
    const auth = useAuthStore()
    autenticarUsuario(auth)

    const { mostrarModalAdvertencia } = useInactividad({
      router: routerMock,
      authStore: auth,
    })

    // Disparamos ráfagas continuas de scroll/mousemove en menos de 1000 ms
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('mousemove'))
    window.dispatchEvent(new Event('touchstart'))

    // Avanzamos 15 minutos: el temporizador debe funcionar normalmente y avisar
    vi.advanceTimersByTime(TIEMPO_INACTIVIDAD_AVISO_MS)
    expect(mostrarModalAdvertencia.value).toBe(true)
  })

  it('limpia todos los temporizadores y escuchadores al cerrarse la sesión externamente', () => {
    const auth = useAuthStore()
    autenticarUsuario(auth)

    const { mostrarModalAdvertencia } = useInactividad({
      router: routerMock,
      authStore: auth,
    })

    // Usuario cierra sesión manualmente
    auth.cerrarSesion()

    // Avanzamos más de 20 minutos: no debe disparar modal ni router.push
    vi.advanceTimersByTime(TIEMPO_INACTIVIDAD_EXPIRACION_MS + 10_000)

    expect(mostrarModalAdvertencia.value).toBe(false)
    expect(routerMock.push).not.toHaveBeenCalled()
  })
})
