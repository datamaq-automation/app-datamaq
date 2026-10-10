import { ApiError } from '@/core/http/client'

// Mapeo de errores del cambio de contraseña a texto para la UI (spec §3.1 y §3.2).
// `mensaje: null` significa que el error lo resuelve el interceptor (sesión vencida → login),
// así que la página no muestra nada.

export interface MensajeError {
  mensaje: string | null
}

export const MENSAJE_NO_DISPONIBLE = 'El cambio de contraseña no está disponible en este momento.'

const MENSAJE_GENERICO = 'No pudimos completar la operación. Intentá de nuevo.'
const MENSAJE_REVISAR_DATOS = 'Revisá los datos ingresados.'
const MENSAJE_REGLAS_CONTRASENA =
  'La nueva contraseña debe tener al menos 8 caracteres, con mayúscula, minúscula y número, y no puede ser igual a la actual.'

function minutosDeEspera(segundos: number | undefined): number | null {
  if (segundos === undefined) return null
  return Math.max(1, Math.ceil(segundos / 60))
}

/** Errores de `PATCH /request-password-change-code`. */
export function mensajeErrorSolicitud(error: unknown): MensajeError {
  if (!(error instanceof ApiError)) return { mensaje: MENSAJE_GENERICO }

  switch (error.status) {
    case 401:
      // Sin el código de credenciales, es una sesión vencida: la maneja el interceptor.
      return {
        mensaje:
          error.message === 'credenciales_invalidas'
            ? 'La contraseña actual no es correcta.'
            : null,
      }
    case 422:
      return { mensaje: MENSAJE_REVISAR_DATOS }
    case 429: {
      const minutos = minutosDeEspera(error.retryAfterSegundos)
      return {
        mensaje:
          minutos === null
            ? 'Demasiadas solicitudes. Esperá unos minutos y volvé a intentar.'
            : `Demasiadas solicitudes. Intentá de nuevo en ${minutos} min.`,
      }
    }
    case 503:
      // Nunca se muestra el detalle técnico (p. ej. "falta OTP_HMAC_KEY").
      return {
        mensaje:
          error.message === 'envio_codigo_no_disponible'
            ? 'No pudimos enviar el código. Intentá más tarde.'
            : MENSAJE_NO_DISPONIBLE,
      }
    default:
      return { mensaje: MENSAJE_GENERICO }
  }
}

/** Errores de `PATCH /confirm-password-change`. */
export function mensajeErrorConfirmacion(error: unknown): MensajeError {
  if (!(error instanceof ApiError)) return { mensaje: MENSAJE_GENERICO }

  switch (error.status) {
    case 400:
      if (error.message === 'codigo_invalido_o_expirado') {
        return { mensaje: 'El código es incorrecto o venció. Pedí uno nuevo.' }
      }
      // Un detalle con espacios es texto legible del backend; un código suelto no se muestra.
      return {
        mensaje: error.message.includes(' ') ? error.message : MENSAJE_REGLAS_CONTRASENA,
      }
    case 401:
      return { mensaje: null }
    case 422:
      return { mensaje: MENSAJE_REVISAR_DATOS }
    case 429:
      return { mensaje: 'Demasiados intentos. Pedí un código nuevo más tarde.' }
    case 503:
      return { mensaje: MENSAJE_NO_DISPONIBLE }
    default:
      return { mensaje: MENSAJE_GENERICO }
  }
}
