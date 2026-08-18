import type { Pinia } from 'pinia'

import { obtenerUsuarioActual } from '@/core/services/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { logInfo } from '@/shared/utils/logger'

/**
 * Restaura la sesión al arrancar mediante `GET /api/auth/me` (D-01).
 * La cookie HttpOnly viaja automáticamente; 200 confirma sesión activa y provee usuario/rol.
 */
export async function restaurarSesion(pinia: Pinia): Promise<void> {
  try {
    const me = await obtenerUsuarioActual()
    useAuthStore(pinia).restaurarSesion(me)
  } catch {
    // Sin cookie válida: la sesión queda anónima.
    logInfo('auth:restauracion:anonimo')
  }
}
