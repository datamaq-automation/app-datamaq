import type { Pinia } from 'pinia'

import { ApiError } from '@/core/http/client'
import { obtenerUsuarioActual } from '@/core/services/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { logDebug, logError } from '@/shared/utils/logger'

/**
 * Restaura la sesión al arrancar mediante `GET /api/auth/me` (D-01).
 * La cookie HttpOnly viaja automáticamente; 200 confirma sesión activa y provee usuario/rol.
 */
export async function restaurarSesion(pinia: Pinia): Promise<void> {
  try {
    const me = await obtenerUsuarioActual()
    useAuthStore(pinia).restaurarSesion(me)
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      // Sin cookie válida: la sesión queda anónima (caso normal).
      logDebug('auth:restauracion:anonimo')
      return
    }
    // Desincronización frontend/backend u otro fallo: visible en consola.
    logError('auth:restauracion:error', metadatosDeError(error))
  }
}

function metadatosDeError(error: unknown): Record<string, unknown> {
  if (error instanceof ApiError) {
    const metadatos: Record<string, unknown> = { status: error.status, detalle: error.message }
    if (error.requestId !== undefined) metadatos['request_id'] = error.requestId
    return metadatos
  }
  return { detalle: error instanceof Error ? error.message : String(error) }
}
