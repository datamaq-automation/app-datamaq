import { defineStore } from 'pinia'
import { ref } from 'vue'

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

  async function enviarConsulta(textoUsuario: string, _deviceId?: string) {
    const msgUsuario: MensajeCopilot = {
      id: `usr-${Date.now()}`,
      rol: 'usuario',
      texto: textoUsuario,
      timestamp: new Date().toISOString(),
    }
    mensajes.value.push(msgUsuario)

    // Respuesta simulada de diagnóstico electrotécnico
    let respuestaTexto =
      'El factor de potencia actual está dentro de los parámetros normativos esperados (cos φ ≥ 0.95).'
    if (textoUsuario.toLowerCase().includes('factor de potencia')) {
      respuestaTexto =
        'Analizando el historial: Se registran fluctuaciones puntuales. Se sugiere verificar el banco de capacitores comercial.'
    }

    const msgAsistente: MensajeCopilot = {
      id: `ast-${Date.now()}`,
      rol: 'asistente',
      texto: respuestaTexto,
      timestamp: new Date().toISOString(),
    }
    mensajes.value.push(msgAsistente)
  }

  const chatAbierto = ref(false)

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
  }

  return {
    mensajes,
    chatAbierto,
    enviarConsulta,
    limpiarHistorial,
    abrirChat,
    cerrarChat,
  }
})
