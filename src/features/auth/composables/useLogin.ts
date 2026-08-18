import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { ApiError } from '@/core/http/client'
import { LoginRequestSchema } from '@/core/schemas/auth'
import {
  entrarComoInvitado as entrarComoInvitadoService,
  login,
  logout,
} from '@/core/services/auth'
import type { LoginRequest } from '@/core/types/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'

function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Usuario o contraseña incorrectos'
    if (error.status === 403) return 'La cuenta está deshabilitada'
    if (error.status === 422) return 'Datos de entrada inválidos'
    if (error.status === 429) {
      return error.retryAfterSegundos !== undefined
        ? `Demasiados intentos, reintentá en ${error.retryAfterSegundos} segundos`
        : error.message
    }
    return error.message
  }
  return error instanceof Error ? error.message : 'No se pudo iniciar sesión'
}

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
      const respuesta = await login(validas)
      auth.iniciarSesion(validas.usuario, respuesta)
      await router.push('/')
      return true
    } catch (e) {
      error.value = mensajeDeError(e)
      return false
    } finally {
      cargando.value = false
    }
  }

  async function entrarComoInvitado(): Promise<boolean> {
    cargando.value = true
    error.value = null
    try {
      const respuesta = await entrarComoInvitadoService()
      auth.iniciarSesionInvitado(respuesta)
      await router.push('/')
      return true
    } catch (e) {
      error.value = mensajeDeError(e)
      return false
    } finally {
      cargando.value = false
    }
  }

  async function cerrarSesion(): Promise<void> {
    try {
      await logout()
    } catch {
      // La cookie puede estar vencida o el backend inalcanzable: el cierre local es incondicional.
    }
    auth.cerrarSesion()
    await router.push('/login')
  }

  return { cargando, error, iniciarSesion, entrarComoInvitado, cerrarSesion }
}
