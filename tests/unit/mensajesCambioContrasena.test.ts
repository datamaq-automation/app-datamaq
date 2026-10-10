import { describe, expect, it } from 'vitest'

import { ApiError } from '@/core/http/client'
import {
  MENSAJE_NO_DISPONIBLE,
  mensajeErrorConfirmacion,
  mensajeErrorSolicitud,
} from '@/features/perfil/services/mensajesCambioContrasena'

describe('features/perfil/services/mensajesCambioContrasena', () => {
  describe('mensajeErrorSolicitud', () => {
    it('T5 401 credenciales_invalidas → la contraseña actual no es correcta', () => {
      const r = mensajeErrorSolicitud(
        new ApiError(
          'Usuario o contraseña incorrectos.',
          401,
          undefined,
          undefined,
          'credenciales_invalidas',
        ),
      )
      expect(r.mensaje).toBe('La contraseña actual no es correcta.')
    })

    it('401 sin credenciales (sesión vencida) no muestra mensaje propio', () => {
      const r = mensajeErrorSolicitud(new ApiError('token_expirado', 401))
      expect(r.mensaje).toBeNull()
    })

    it('T6 429 con Retry-After de 300 s → "5 min"', () => {
      const r = mensajeErrorSolicitud(new ApiError('Demasiadas', 429, 300))
      expect(r.mensaje).toBe('Demasiadas solicitudes. Intentá de nuevo en 5 min.')
    })

    it('T7 503 envio_codigo_no_disponible → mensaje de envío', () => {
      const r = mensajeErrorSolicitud(
        new ApiError(
          'No pudimos enviar el código. Intentá más tarde.',
          503,
          undefined,
          undefined,
          'envio_codigo_no_disponible',
        ),
      )
      expect(r.mensaje).toBe('No pudimos enviar el código. Intentá más tarde.')
    })

    it('T8 503 con detalle técnico (falta OTP_HMAC_KEY) → genérico, sin el detalle', () => {
      const r = mensajeErrorSolicitud(
        new ApiError('cambio_contrasena_no_disponible: falta OTP_HMAC_KEY', 503),
      )
      expect(r.mensaje).toBe(MENSAJE_NO_DISPONIBLE)
      expect(r.mensaje).not.toMatch(/OTP_HMAC_KEY/)
    })

    it('422 → revisá los datos', () => {
      const r = mensajeErrorSolicitud(new ApiError('Datos de entrada inválidos', 422))
      expect(r.mensaje).toBe('Revisá los datos ingresados.')
    })

    it('error que no es ApiError → mensaje genérico', () => {
      expect(mensajeErrorSolicitud(new Error('x')).mensaje).toBe(
        'No pudimos completar la operación. Intentá de nuevo.',
      )
    })
  })

  describe('mensajeErrorConfirmacion', () => {
    it('T9 400 codigo_invalido_o_expirado → mensaje de código', () => {
      const r = mensajeErrorConfirmacion(
        new ApiError(
          'El código es incorrecto o venció.',
          400,
          undefined,
          undefined,
          'codigo_invalido_o_expirado',
        ),
      )
      expect(r.mensaje).toBe('El código es incorrecto o venció. Pedí uno nuevo.')
    })

    it('T10 400 contrasena_debil → texto fijo que cubre reglas e igualdad con la actual', () => {
      const r = mensajeErrorConfirmacion(
        new ApiError(
          'La contraseña no cumple con los requisitos de seguridad.',
          400,
          undefined,
          undefined,
          'contrasena_debil',
        ),
      )
      expect(r.mensaje).toBe(
        'La nueva contraseña debe tener al menos 8 caracteres, con mayúscula, minúscula y número, y ser distinta de la actual.',
      )
    })

    it('T11 429 → mensaje de intentos', () => {
      const r = mensajeErrorConfirmacion(new ApiError('DemasiadosIntentosError', 429))
      expect(r.mensaje).toBe('Demasiados intentos. Pedí un código nuevo más tarde.')
    })

    it('503 sin OTP_HMAC_KEY → genérico', () => {
      const r = mensajeErrorConfirmacion(new ApiError('falta OTP_HMAC_KEY', 503))
      expect(r.mensaje).toBe(MENSAJE_NO_DISPONIBLE)
    })

    it('401 → lo resuelve el interceptor', () => {
      expect(mensajeErrorConfirmacion(new ApiError('token_expirado', 401)).mensaje).toBeNull()
    })
  })
})
