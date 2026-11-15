import { getActivePinia } from 'pinia'

import { desconectarTodosLosWebSockets } from '@/core/services/websocket'
import { TEMA_STORAGE_KEY } from '@/shared/config/constants'
import { logDebug, logError } from '@/shared/utils/logger'

export type HookPurga = () => void | Promise<void>

const hooksPurga = new Set<HookPurga>()

/**
 * Registra un hook a invocar durante la purga de sesión.
 * Devuelve una función para desregistrar el hook.
 */
export function registrarHookPurga(hook: HookPurga): () => void {
  hooksPurga.add(hook)
  return () => {
    hooksPurga.delete(hook)
  }
}

/**
 * Purga el almacenamiento en el navegador (ISO 27001 A.8.11).
 * Preserva exclusivamente la preferencia de tema visual de la interfaz.
 */
export function purgarStorageNavegador(): void {
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.clear()
    } catch (err) {
      logError('purga:error_session_storage', { error: err })
    }
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const tema = localStorage.getItem(TEMA_STORAGE_KEY)
      localStorage.clear()
      if (tema !== null) {
        localStorage.setItem(TEMA_STORAGE_KEY, tema)
      }
    } catch (err) {
      logError('purga:error_local_storage', { error: err })
    }
  }
}

interface StoreConReset {
  $reset?: () => void
}

/**
 * Resetea los stores reactivos de Pinia con telemetría y datos operativos en memoria.
 * Excluye explícitamente el store 'auth' (cuyo estado ya fue limpiado por quien invoca la purga)
 * y el store 'theme' (preferencia visual de la estación de trabajo).
 */
export function resetearStoresMemoria(): void {
  const pinia = getActivePinia()
  if (!pinia) return

  const storesInternos = (pinia as unknown as { _s?: Map<string, StoreConReset> })._s
  if (!storesInternos || typeof storesInternos.entries !== 'function') return

  for (const [id, store] of storesInternos.entries()) {
    if (id === 'auth' || id === 'theme') continue
    if (typeof store.$reset === 'function') {
      try {
        store.$reset()
      } catch (err) {
        logError('purga:error_reset_store', { id, error: err })
      }
    }
  }
}

/**
 * Coordinador de Purga Atómica de Sesión (ISO 27001 A.5.15 y A.8.11 / Issue #74).
 * 1. Desconecta y cancela reintentos de todas las conexiones WebSocketClient vivas.
 * 2. Resetea los stores de Pinia con telemetría y datos operativos en memoria.
 * 3. Ejecuta hooks específicos registrados por módulos (ej. caché de instantáneas).
 * 4. Purga sessionStorage y localStorage preservando únicamente el tema visual.
 * 5. Notifica eventos de cierre 'auth:purga-sesion' y 'auth:logout'.
 */
export function purgarSesion(): void {
  logDebug('purga:iniciando', { timestamp: new Date().toISOString() })

  // 1. Desconectar WebSockets
  try {
    desconectarTodosLosWebSockets()
  } catch (err) {
    logError('purga:error_desconectar_ws', { error: err })
  }

  // 2. Resetear stores Pinia en memoria
  resetearStoresMemoria()

  // 3. Ejecutar hooks registrados
  for (const hook of hooksPurga) {
    try {
      const resultado = hook()
      if (resultado && typeof (resultado as Promise<void>).catch === 'function') {
        void (resultado as Promise<void>).catch((err: unknown) => {
          logError('purga:error_hook_async', { error: err })
        })
      }
    } catch (err) {
      logError('purga:error_hook', { error: err })
    }
  }

  // 4. Limpieza de storage en navegador
  purgarStorageNavegador()

  // 5. Notificación global
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('auth:purga-sesion'))
      window.dispatchEvent(new CustomEvent('auth:logout'))
    } catch (err) {
      logError('purga:error_dispatch_event', { error: err })
    }
  }
}
