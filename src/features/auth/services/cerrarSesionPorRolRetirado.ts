import { logout } from '@/core/services/auth'
import type { useAuthStore } from '@/features/auth/stores/authStore'
import { logWarn } from '@/shared/utils/logger'

/**
 * Cierra la sesión local cuando el backend devolvió un rol retirado. El store ya quedó sin sesión y
 * con el aviso pendiente; acá se pide al backend que revoque la cookie HttpOnly. Si ese paso falla
 * (cookie vencida o backend caído), el cierre local igual es incondicional: el aviso se vuelve a
 * mostrar en el siguiente arranque, sin bucle, porque /login no redirige por la presencia de cookie.
 */
export async function cerrarSesionPorRolRetirado(
  auth: ReturnType<typeof useAuthStore>,
): Promise<void> {
  try {
    await logout()
  } catch {
    logWarn('auth:rol_retirado:logout_fallo', {})
  }
  auth.cerrarSesion()
  window.dispatchEvent(new CustomEvent('auth:logout'))
}
