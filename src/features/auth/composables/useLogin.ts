import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { LoginRequestSchema } from '@/core/schemas/auth'
import type { LoginRequest } from '@/core/types/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'

/** Composable de login demo local (Fase 1; ver docs/contrato-auth.md). */
export function useLogin() {
  const auth = useAuthStore()
  const router = useRouter()
  const cargando = ref(false)
  const error = ref<string | null>(null)

  async function iniciarSesion(credenciales: LoginRequest): Promise<boolean> {
    cargando.value = true
    error.value = null
    try {
      const validas = LoginRequestSchema.parse(credenciales)
      // Simulación de latencia de red; sin endpoint real en Fase 1.
      await new Promise((resolve) => setTimeout(resolve, 200))
      auth.iniciarSesion(validas.usuario)
      await router.push('/')
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No se pudo iniciar sesión'
      return false
    } finally {
      cargando.value = false
    }
  }

  async function cerrarSesion(): Promise<void> {
    auth.cerrarSesion()
    await router.push('/login')
  }

  return { cargando, error, iniciarSesion, cerrarSesion }
}
