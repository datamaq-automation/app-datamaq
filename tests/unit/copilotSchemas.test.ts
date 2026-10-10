import { describe, it, expect } from 'vitest'
import {
  PreguntaAsistenteRequestSchema,
  PreguntaAsistenteResponseSchema,
} from '@/core/schemas/copilot'

describe('core/schemas/copilot', () => {
  describe('PreguntaAsistenteRequestSchema', () => {
    it('valida una solicitud válida con todos los campos', () => {
      const payload = {
        pregunta: '¿Cuál es el factor de potencia actual?',
        conversacion_id: 'conv-123',
        usuario_consiente_envio_groq: true,
      }
      const resultado = PreguntaAsistenteRequestSchema.safeParse(payload)
      expect(resultado.success).toBe(true)
    })

    it('permite conversacion_id nulo u omitido', () => {
      const payload = {
        pregunta: '¿Hay alertas activas?',
        usuario_consiente_envio_groq: false,
      }
      const resultado = PreguntaAsistenteRequestSchema.safeParse(payload)
      expect(resultado.success).toBe(true)
    })

    it('falla si la pregunta tiene menos de 2 caracteres', () => {
      const payload = {
        pregunta: 'a',
        usuario_consiente_envio_groq: false,
      }
      const resultado = PreguntaAsistenteRequestSchema.safeParse(payload)
      expect(resultado.success).toBe(false)
    })

    it('falla si falta usuario_consiente_envio_groq', () => {
      const payload = {
        pregunta: '¿Cómo estamos hoy?',
      }
      const resultado = PreguntaAsistenteRequestSchema.safeParse(payload)
      expect(resultado.success).toBe(false)
    })
  })

  describe('PreguntaAsistenteResponseSchema', () => {
    it('valida una respuesta exitosa con Groq', () => {
      const payload = {
        respuesta: 'El factor de potencia medio es 0.96.',
        intencion_detectada: 'RESUMEN_TELEMETRIA',
        consentimiento_requerido: false,
        enviado_a_groq: true,
        razon_sin_groq: null,
      }
      const resultado = PreguntaAsistenteResponseSchema.safeParse(payload)
      expect(resultado.success).toBe(true)
    })

    it('valida una respuesta cuando se requiere consentimiento', () => {
      const payload = {
        respuesta:
          'Para analizar en profundidad se requiere autorización para procesar vía IA remota.',
        intencion_detectada: 'RESUMEN_TELEMETRIA',
        consentimiento_requerido: true,
        enviado_a_groq: false,
        razon_sin_groq: 'sin_consentimiento',
      }
      const resultado = PreguntaAsistenteResponseSchema.safeParse(payload)
      expect(resultado.success).toBe(true)
    })

    it('falla si falta el campo respuesta', () => {
      const payload = {
        intencion_detectada: null,
        consentimiento_requerido: false,
        enviado_a_groq: false,
      }
      const resultado = PreguntaAsistenteResponseSchema.safeParse(payload)
      expect(resultado.success).toBe(false)
    })
  })
})
