import { httpClient } from '@/core/http/client'
import {
  CambiarContraseñaResponseSchema,
  type CambiarContraseñaConfirm,
  type CambiarContraseñaRequest,
  type CambiarContraseñaResponse,
} from '@/features/perfil/schemas/cambiarContrasena'

const RUTA_SOLICITAR = '/api/v1/auth/request-password-change-code'
const RUTA_CONFIRMAR = '/api/v1/auth/confirm-password-change'

// Un 200 con forma inesperada se reporta en español, sin el volcado técnico de Zod.
const MENSAJE_RESPUESTA_INVALIDA =
  'No pudimos procesar la respuesta del servidor. Intentá de nuevo.'

function parsearRespuesta(data: unknown): CambiarContraseñaResponse {
  const resultado = CambiarContraseñaResponseSchema.safeParse(data)
  if (!resultado.success) throw new Error(MENSAJE_RESPUESTA_INVALIDA)
  return resultado.data
}

/** Pide el código por email. Requiere la contraseña actual; los errores llegan como `ApiError`. */
export async function requestPasswordChangeCode(
  passwordActual: string,
): Promise<CambiarContraseñaResponse> {
  const payload: CambiarContraseñaRequest = { password_actual: passwordActual }
  const { data } = await httpClient.patch(RUTA_SOLICITAR, payload)
  return parsearRespuesta(data)
}

/**
 * Confirma el cambio. Tras un 200 el backend revoca todas las sesiones: quien llama debe cerrar la
 * sesión local sin reintentar con el token anterior.
 */
export async function confirmPasswordChange(
  codigo: string,
  passwordNueva: string,
  passwordNuevaConfirm: string,
): Promise<CambiarContraseñaResponse> {
  const payload: CambiarContraseñaConfirm = {
    codigo,
    password_nueva: passwordNueva,
    password_nueva_confirm: passwordNuevaConfirm,
  }
  const { data } = await httpClient.patch(RUTA_CONFIRMAR, payload)
  return parsearRespuesta(data)
}
