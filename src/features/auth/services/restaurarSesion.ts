import type { Pinia } from 'pinia'

import { httpClient } from '@/core/http/client'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { USUARIO_STORAGE_KEY } from '@/shared/config/constants'

/**
 * Restaura la sesión al arrancar: sondea un endpoint protegido.
 * La cookie HttpOnly viaja automáticamente; 200 confirma sesión activa.
 */
export async function restaurarSesion(pinia: Pinia): Promise<void> {
  try {
    await httpClient.get('/api/planes')
    const usuario = sessionStorage.getItem(USUARIO_STORAGE_KEY)
    if (usuario) useAuthStore(pinia).restaurarSesion(usuario)
  } catch {
    // Sin cookie válida: la sesión queda anónima.
  }
}
