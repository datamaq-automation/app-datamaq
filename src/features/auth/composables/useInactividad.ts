import { getCurrentScope, onScopeDispose, ref, watch, type Ref } from 'vue'
import { useRouter, type Router } from 'vue-router'

import { useAuthStore } from '@/features/auth/stores/authStore'
import {
  TIEMPO_INACTIVIDAD_AVISO_MS,
  TIEMPO_INACTIVIDAD_EXPIRACION_MS,
} from '@/shared/config/constants'
import { logDebug, logInfo } from '@/shared/utils/logger'

export interface OpcionesInactividad {
  tiempoAvisoMs?: number
  tiempoExpiracionMs?: number
  alExpirar?: () => void | Promise<void>
  router?: Router
  authStore?: ReturnType<typeof useAuthStore>
}

export interface ControlInactividad {
  mostrarModalAdvertencia: Ref<boolean>
  segundosRestantes: Ref<number>
  extenderSesion: () => void
  detener: () => void
  reiniciar: () => void
}

const EVENTOS_MONITOREADOS = ['mousemove', 'keydown', 'touchstart', 'scroll'] as const
const THROTTLE_EVENTOS_MS = 1_000

/**
 * Composable de Inactividad de Terminal Industrial (ISO 27001 A.5.15 y A.8.11 / Issue #74).
 *
 * Monitorea interacciones del operador (mouse, teclado, touch, scroll) con throttle de 1s.
 * Despliega advertencia a los 15 minutos (configurable) con cuenta regresiva.
 * A los 20 minutos (configurable) purga y cierra la sesión redirigiendo a /login?motivo=inactividad.
 */
export function useInactividad(opciones: OpcionesInactividad = {}): ControlInactividad {
  const auth = opciones.authStore ?? useAuthStore()

  let router: Router | null = null
  if (opciones.router) {
    router = opciones.router
  } else {
    try {
      router = useRouter()
    } catch (err) {
      logDebug('auth:inactividad:router_no_disponible', {
        error: err instanceof Error ? err.message : String(err),
      })
      router = null
    }
  }

  const tiempoAvisoMs = opciones.tiempoAvisoMs ?? TIEMPO_INACTIVIDAD_AVISO_MS
  const tiempoExpiracionMs = opciones.tiempoExpiracionMs ?? TIEMPO_INACTIVIDAD_EXPIRACION_MS

  const mostrarModalAdvertencia = ref(false)
  const segundosRestantes = ref(0)

  let temporizadorAviso: ReturnType<typeof setTimeout> | null = null
  let temporizadorExpiracion: ReturnType<typeof setTimeout> | null = null
  let intervaloCuentaRegresiva: ReturnType<typeof setInterval> | null = null

  let ultimoTimestampEvento = 0
  let timestampExpiracion = 0
  let escuchadoresRegistrados = false

  function limpiarTemporizadores(): void {
    if (temporizadorAviso !== null) {
      clearTimeout(temporizadorAviso)
      temporizadorAviso = null
    }
    if (temporizadorExpiracion !== null) {
      clearTimeout(temporizadorExpiracion)
      temporizadorExpiracion = null
    }
    if (intervaloCuentaRegresiva !== null) {
      clearInterval(intervaloCuentaRegresiva)
      intervaloCuentaRegresiva = null
    }
  }

  async function ejecutarCierrePorInactividad(): Promise<void> {
    limpiarTemporizadores()
    mostrarModalAdvertencia.value = false
    segundosRestantes.value = 0

    logInfo('auth:inactividad:expirada', {
      tiempoInactividadMs: tiempoExpiracionMs,
      timestamp: new Date().toISOString(),
    })

    if (opciones.alExpirar) {
      await opciones.alExpirar()
      return
    }

    auth.cerrarSesion()

    if (router) {
      await router.push({ path: '/login', query: { motivo: 'inactividad' } })
    } else if (typeof window !== 'undefined') {
      window.location.href = '/login?motivo=inactividad'
    }
  }

  function iniciarTemporizadores(): void {
    limpiarTemporizadores()
    mostrarModalAdvertencia.value = false
    segundosRestantes.value = 0

    if (!auth.estaAutenticado) {
      return
    }

    const ahora = Date.now()
    timestampExpiracion = ahora + tiempoExpiracionMs

    // 1. Temporizador de aviso previo
    temporizadorAviso = setTimeout(() => {
      if (!auth.estaAutenticado) return

      mostrarModalAdvertencia.value = true
      const deltaRestante = Math.max(0, Math.ceil((timestampExpiracion - Date.now()) / 1000))
      segundosRestantes.value = deltaRestante

      logDebug('auth:inactividad:aviso_mostrado', { segundosRestantes: deltaRestante })

      // Inicia intervalo de actualización de cuenta regresiva
      intervaloCuentaRegresiva = setInterval(() => {
        if (!auth.estaAutenticado) {
          limpiarTemporizadores()
          return
        }
        const restantes = Math.max(0, Math.ceil((timestampExpiracion - Date.now()) / 1000))
        segundosRestantes.value = restantes
        if (restantes <= 0) {
          if (intervaloCuentaRegresiva !== null) {
            clearInterval(intervaloCuentaRegresiva)
            intervaloCuentaRegresiva = null
          }
        }
      }, 1000)
    }, tiempoAvisoMs)

    // 2. Temporizador de expiración forzosa
    temporizadorExpiracion = setTimeout(() => {
      if (!auth.estaAutenticado) return
      void ejecutarCierrePorInactividad()
    }, tiempoExpiracionMs)
  }

  function manejarInteraccion(): void {
    if (!auth.estaAutenticado) return

    const ahora = Date.now()
    if (ahora - ultimoTimestampEvento < THROTTLE_EVENTOS_MS) {
      return
    }
    ultimoTimestampEvento = ahora

    // Si el modal estaba visible, la interacción física del usuario lo oculta y extiende sesión
    mostrarModalAdvertencia.value = false
    iniciarTemporizadores()
  }

  function registrarEscuchadores(): void {
    if (escuchadoresRegistrados || typeof window === 'undefined') return
    for (const evento of EVENTOS_MONITOREADOS) {
      window.addEventListener(evento, manejarInteraccion, { passive: true })
    }
    escuchadoresRegistrados = true
  }

  function removerEscuchadores(): void {
    if (!escuchadoresRegistrados || typeof window === 'undefined') return
    for (const evento of EVENTOS_MONITOREADOS) {
      window.removeEventListener(evento, manejarInteraccion)
    }
    escuchadoresRegistrados = false
  }

  function extenderSesion(): void {
    logDebug('auth:inactividad:extendida_por_usuario')
    mostrarModalAdvertencia.value = false
    iniciarTemporizadores()
  }

  function detener(): void {
    limpiarTemporizadores()
    removerEscuchadores()
    mostrarModalAdvertencia.value = false
    segundosRestantes.value = 0
  }

  watch(
    () => auth.estaAutenticado,
    (autenticado) => {
      if (autenticado) {
        iniciarTemporizadores()
        registrarEscuchadores()
      } else {
        detener()
      }
    },
    { immediate: true, flush: 'sync' },
  )

  if (getCurrentScope()) {
    onScopeDispose(() => {
      detener()
    })
  }

  return {
    mostrarModalAdvertencia,
    segundosRestantes,
    extenderSesion,
    detener,
    reiniciar: iniciarTemporizadores,
  }
}
