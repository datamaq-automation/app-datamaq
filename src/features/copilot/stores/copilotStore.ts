import { defineStore } from 'pinia'
import { ref } from 'vue'

import { httpClient } from '@/core/http/client'
import { PreguntaAsistenteResponseSchema } from '@/core/schemas/copilot'
import type { PreguntaAsistenteRequest } from '@/core/types/copilot'
import { MARCA } from '@/shared/config/marca'

export interface MensajeCopilot {
  id: string
  rol: 'usuario' | 'asistente'
  texto: string
  timestamp: string
}

export const useCopilotStore = defineStore('copilot', () => {
  const mensajes = ref<MensajeCopilot[]>([
    {
      id: 'init-1',
      rol: 'asistente',
      texto: `¡Hola! Soy tu asistente de diagnóstico electrotécnico ${MARCA.nombreCorto}. ¿En qué puedo ayudarte hoy?`,
      timestamp: new Date().toISOString(),
    },
  ])

  const permiteIaRemota = ref(false)
  const ultimoConsentimientoRequerido = ref(false)
  const conversacionId = ref<string | null>(null)
  const enviando = ref(false)
  const chatAbierto = ref(false)

  async function enviarConsulta(textoUsuario: string, _deviceId?: string) {
    const textoLimpio = textoUsuario.trim()
    if (!textoLimpio) return

    const msgUsuario: MensajeCopilot = {
      id: `usr-${Date.now()}`,
      rol: 'usuario',
      texto: textoLimpio,
      timestamp: new Date().toISOString(),
    }
    mensajes.value.push(msgUsuario)

    enviando.value = true

    try {
      const payload: PreguntaAsistenteRequest = {
        pregunta: textoLimpio,
        conversacion_id: conversacionId.value,
        usuario_consiente_envio_groq: permiteIaRemota.value,
      }

      const { data } = await httpClient.post<unknown>('/api/v1/asistente/preguntar', payload)
      const parseado = PreguntaAsistenteResponseSchema.safeParse(data)

      const respuestaTexto = parseado.success
        ? parseado.data.respuesta
        : typeof data === 'object' && data !== null && 'respuesta' in data
          ? String((data as { respuesta: unknown }).respuesta)
          : 'Respuesta recibida del asistente.'

      ultimoConsentimientoRequerido.value = Boolean(
        parseado.success && parseado.data.consentimiento_requerido,
      )

      const msgAsistente: MensajeCopilot = {
        id: `ast-${Date.now()}`,
        rol: 'asistente',
        texto: respuestaTexto,
        timestamp: new Date().toISOString(),
      }
      mensajes.value.push(msgAsistente)
    } catch {
      ultimoConsentimientoRequerido.value = false
      const msgError: MensajeCopilot = {
        id: `ast-err-${Date.now()}`,
        rol: 'asistente',
        texto:
          'No fue posible conectar con el asistente de la planta en este momento. Por favor, verifica la conexión o reintenta en unos instantes.',
        timestamp: new Date().toISOString(),
      }
      mensajes.value.push(msgError)
    } finally {
      enviando.value = false
    }
  }

  function abrirChat() {
    chatAbierto.value = true
  }

  function cerrarChat() {
    chatAbierto.value = false
  }

  function limpiarHistorial() {
    mensajes.value = [
      {
        id: 'init-1',
        rol: 'asistente',
        texto: `¡Hola! Soy tu asistente de diagnóstico electrotécnico ${MARCA.nombreCorto}. ¿En qué puedo ayudarte hoy?`,
        timestamp: new Date().toISOString(),
      },
    ]
    ultimoConsentimientoRequerido.value = false
    conversacionId.value = null
  }

  return {
    mensajes,
    permiteIaRemota,
    ultimoConsentimientoRequerido,
    conversacionId,
    enviando,
    chatAbierto,
    enviarConsulta,
    limpiarHistorial,
    abrirChat,
    cerrarChat,
  }
})
