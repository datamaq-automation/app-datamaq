import type { CambiarContraseñaResponse } from '../schemas/cambiarContrasena'

// TODO: Reemplazar con apiClient real cuando E1-E5 del backend esté implementado
// import { apiClient } from '@/core/services/apiClient'
// import type { CambiarContraseñaRequest, CambiarContraseñaConfirm } from '../schemas/cambiarContrasena'

export async function requestPasswordChangeCode(
  contraseña_actual: string,
): Promise<CambiarContraseñaResponse> {
  // TODO: Usar apiClient real
  // const payload: CambiarContraseñaRequest = { contraseña_actual }
  // const response = await apiClient.patch<CambiarContraseñaResponse>(
  //   '/api/v1/auth/request-password-change-code',
  //   payload
  // )
  // return response.data
  return mockRequestPasswordChangeCode(contraseña_actual)
}

export async function confirmPasswordChange(
  codigo: string,
  password_nueva: string,
  password_nueva_confirm: string,
): Promise<CambiarContraseñaResponse> {
  // TODO: Usar apiClient real
  // const payload: CambiarContraseñaConfirm = {
  //   codigo,
  //   password_nueva,
  //   password_nueva_confirm
  // }
  // const response = await apiClient.patch<CambiarContraseñaResponse>(
  //   '/api/v1/auth/confirm-password-change',
  //   payload
  // )
  // return response.data
  return mockConfirmPasswordChange(codigo, password_nueva, password_nueva_confirm)
}

// Mock para tests/desarrollo (sin backend E1-E5)
export function mockRequestPasswordChangeCode(
  contraseña_actual: string,
): Promise<CambiarContraseñaResponse> {
  if (contraseña_actual.length === 0) {
    return Promise.reject(new Error('Contraseña actual requerida'))
  }
  return Promise.resolve({
    status: 'codigo_enviado',
    email_destino: 'usuario@example.com',
    mensaje: 'Código enviado a tu email',
  })
}

export function mockConfirmPasswordChange(
  codigo: string,
  password_nueva: string,
  password_nueva_confirm: string,
): Promise<CambiarContraseñaResponse> {
  if (codigo !== '1234') {
    return Promise.reject(new Error('Código inválido'))
  }
  if (password_nueva !== password_nueva_confirm) {
    return Promise.reject(new Error('Las contraseñas no coinciden'))
  }
  return Promise.resolve({
    status: 'cambio_exitoso',
    mensaje: 'Contraseña cambiada exitosamente',
  })
}
