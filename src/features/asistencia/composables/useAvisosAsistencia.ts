import { onBeforeUnmount, onMounted } from 'vue'

import { AvisoConversacionSchema } from '@/core/schemas/asistencia'
import { TOPICO_CONVERSACION } from '@/core/services/asistencia'
import { ParticipanteEnlace } from '@/core/services/websocket/enlace'
import type { AvisoConversacion } from '@/core/types/asistencia'

/** Varios avisos seguidos se juntan en un pedido al principio y otro al final. */
export const AGRUPAR_AVISOS_MS = 2_000

/**
 * Llama a `buscar` cuando el servidor avisa que algo cambió. También una vez al recuperar el enlace y
 * al volver a la pestaña, por lo que se haya perdido. No consulta por reloj.
 */
export function useAvisosAsistencia(opciones: {
  interesa: (aviso: AvisoConversacion) => boolean
  buscar: () => void
}): void {
  const enlace = new ParticipanteEnlace()
  let espera: ReturnType<typeof setTimeout> | undefined
  let pendiente = false
  let cortado = false

  function pedir(): void {
    // Oculta no hace falta: se busca al volver.
    if (document.visibilityState !== 'visible') return
    if (espera !== undefined) {
      pendiente = true
      return
    }
    opciones.buscar()
    espera = setTimeout(() => {
      espera = undefined
      if (!pendiente) return
      pendiente = false
      pedir()
    }, AGRUPAR_AVISOS_MS)
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', pedir)
    enlace.conectar(
      ({ topic, data }) => {
        if (topic !== TOPICO_CONVERSACION) return
        const aviso = AvisoConversacionSchema.safeParse(data)
        if (aviso.success && opciones.interesa(aviso.data)) pedir()
      },
      (estado) => {
        if (estado === 'conectado' && cortado) pedir()
        if (estado !== 'conectando') cortado = estado === 'desconectado'
      },
    )
  })
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', pedir)
    clearTimeout(espera)
    enlace.desconectar()
  })
}
