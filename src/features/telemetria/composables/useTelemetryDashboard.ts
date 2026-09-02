import { computed, onMounted, onUnmounted, watch } from 'vue'

import { AlertaSchema } from '@/core/schemas/alerta'
import {
  WebSocketClient,
  extraerDeviceIdDeTopic,
  extraerSubtopico,
  parsearMensajeInst,
} from '@/core/services/websocket'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { FALLBACK_POLL_INTERVAL_MS, HORAS_HISTORICO_DEFAULT } from '@/shared/config/constants'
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
      telemetria.cargarEnergiasAgregadas(deviceId, 'day', 30),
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
        const deviceIdFallback = delTopic ?? delPayload

        if (subtopico === 'inst') {
          const seleccionado = dispositivoSeleccionado.value
          const resultado = parsearMensajeInst(mensaje.data, deviceIdFallback, mensaje.received_at)

          if (resultado.ok) {
            const deviceId = resultado.lectura.dispositivo_id
            const esDispositivoActivo =
              !seleccionado || seleccionado.id === deviceId || seleccionado.device_uid === deviceId

            if (esDispositivoActivo) {
              telemetria.aplicarMensajeEnVivo(resultado.lectura)
              if (import.meta.env.DEV) {
                logInfo('telemetria:ws_inst_aplicado', {
                  deviceId,
                  potencia_W: resultado.lectura.potencia_activa_total_W,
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

  let fallbackPollingTimer: ReturnType<typeof setInterval> | null = null

  function iniciarFallbackPolling(): void {
    if (fallbackPollingTimer) return
    fallbackPollingTimer = setInterval(() => {
      if (telemetria.estadoConexion !== 'conectado' && dispositivos.seleccionadoId) {
        void recargarTelemetria()
      }
    }, FALLBACK_POLL_INTERVAL_MS)
  }

  function detenerFallbackPolling(): void {
    if (fallbackPollingTimer) {
      clearInterval(fallbackPollingTimer)
      fallbackPollingTimer = null
    }
  }

  onMounted(() => {
    void (async () => {
      await cargarDispositivos()
      if (dispositivos.seleccionadoId && dispositivos.seleccionadoId !== idCargadoActualmente) {
        await cargarHistorico(dispositivos.seleccionadoId)
      }
    })()
    conectarEnVivo()
    iniciarFallbackPolling()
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
    detenerFallbackPolling()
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
    iniciarFallbackPolling,
    detenerFallbackPolling,
  }
}
