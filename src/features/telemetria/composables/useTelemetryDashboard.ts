import { computed, onMounted, onUnmounted, watch } from 'vue'

import { AlertaSchema } from '@/core/schemas/alerta'
import {
  WebSocketClient,
  extraerDeviceIdDeTopic,
  extraerSubtopico,
  normalizarLecturaInstantanea,
} from '@/core/services/websocket'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { DIAS_HISTORICO_DEFAULT, HORAS_HISTORICO_DEFAULT } from '@/shared/config/constants'
import { logInfo } from '@/shared/utils/logger'

export function useTelemetryDashboard() {
  const dispositivos = useDispositivosStore()
  const telemetria = useTelemetriaStore()
  const alertas = useAlertasStore()
  const clienteWs = new WebSocketClient()

  const dispositivoSeleccionado = computed(() => dispositivos.seleccionado)

  async function cargarDispositivos(): Promise<void> {
    await dispositivos.cargarCatalogo()
  }

  let idCargadoActualmente: string | null = null

  async function cargarHistorico(deviceId: string): Promise<void> {
    idCargadoActualmente = deviceId
    await Promise.allSettled([
      telemetria.cargarUltima(deviceId),
      telemetria.cargarInstantaneas(deviceId, HORAS_HISTORICO_DEFAULT),
      telemetria.cargarEnergias(deviceId, DIAS_HISTORICO_DEFAULT),
      alertas.cargar(deviceId),
    ])
  }

  async function recargarTelemetria(deviceId?: string): Promise<void> {
    const targetId = deviceId ?? dispositivoSeleccionado.value?.id
    if (targetId) {
      await cargarHistorico(targetId)
    }
  }

  function seleccionarDispositivo(id: string): void {
    dispositivos.seleccionar(id)
  }

  function conectarEnVivo(): void {
    clienteWs.conectar(
      (mensaje) => {
        const subtopico = extraerSubtopico(mensaje.topic)
        const delTopic = extraerDeviceIdDeTopic(mensaje.topic)
        const delPayload =
          typeof mensaje.data['device_id'] === 'string' ? mensaje.data['device_id'] : null
        const deviceId = delTopic ?? delPayload

        if (subtopico === 'inst' && deviceId !== null) {
          const seleccionado = dispositivoSeleccionado.value
          const esDispositivoActivo =
            !seleccionado || seleccionado.id === deviceId || seleccionado.device_uid === deviceId

          if (esDispositivoActivo) {
            const lectura = normalizarLecturaInstantanea(
              mensaje.data,
              deviceId,
              mensaje.received_at,
            )
            if (lectura) {
              telemetria.aplicarMensajeEnVivo(lectura)
              if (import.meta.env.DEV) {
                logInfo('telemetria:ws_inst_aplicado', {
                  deviceId,
                  potencia_W: lectura.potencia_activa_total_W,
                })
              }
            }
          }
        } else if (subtopico === 'alertas') {
          const resultado = AlertaSchema.safeParse(mensaje.data)
          if (resultado.success) {
            alertas.aplicarAlertaEnVivo(resultado.data)
            if (import.meta.env.DEV) {
              logInfo('telemetria:ws_alerta_aplicada', {
                alertaId: resultado.data.id,
                tipo: resultado.data.tipo_alerta,
              })
            }
          }
        }
      },
      (estado) => telemetria.fijarEstadoConexion(estado),
    )
  }

  onMounted(() => {
    void (async () => {
      await cargarDispositivos()
      if (dispositivos.seleccionadoId && dispositivos.seleccionadoId !== idCargadoActualmente) {
        await cargarHistorico(dispositivos.seleccionadoId)
      }
    })()
    conectarEnVivo()
  })

  watch(
    () => dispositivos.seleccionadoId,
    (nuevoId) => {
      if (nuevoId && nuevoId !== idCargadoActualmente) {
        void cargarHistorico(nuevoId)
      }
    },
  )

  onUnmounted(() => {
    clienteWs.desconectar()
  })

  function reconectar(): void {
    clienteWs.reconectar()
  }

  return {
    dispositivoSeleccionado,
    dispositivos,
    telemetria,
    alertas,
    cargarDispositivos,
    cargarHistorico,
    recargarTelemetria,
    seleccionarDispositivo,
    conectarEnVivo,
    reconectar,
  }
}
