import { computed, onMounted, onUnmounted, watch } from 'vue'

import { useDeviceDataLoader } from '@/features/telemetria/composables/useDeviceDataLoader'
import { useFallbackPolling } from '@/features/telemetria/composables/useFallbackPolling'
import { useLiveTelemetryConnection } from '@/features/telemetria/composables/useLiveTelemetryConnection'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { logDebug, logInfo } from '@/shared/utils/logger'

/**
 * Fachada principal del dashboard de telemetría:
 * Orquesta la carga de datos, suscripción en tiempo real y fallback periódico.
 */
export function useTelemetryDashboard() {
  const dispositivos = useDispositivosStore()
  const telemetria = useTelemetriaStore()
  const alertas = useAlertasStore()

  const dispositivoSeleccionado = computed(() => dispositivos.seleccionado)

  const { idCargadoActualmente, cargarDispositivos, cargarHistorico, recargarTelemetria } =
    useDeviceDataLoader()

  const { conectarEnVivo, reconectar, desconectar } = useLiveTelemetryConnection({
    obtenerDispositivoSeleccionado: () => dispositivoSeleccionado.value,
    alRecibirInstantanea: (lectura) => telemetria.aplicarMensajeEnVivo(lectura),
    alRecibirAlerta: (alerta) => alertas.aplicarAlertaEnVivo(alerta),
    alCambiarEstadoConexion: (estado) => telemetria.fijarEstadoConexion(estado),
  })

  const { iniciarFallbackPolling, detenerFallbackPolling } = useFallbackPolling(
    () => telemetria.estadoConexion === 'conectado',
    () => !!dispositivos.seleccionadoId,
    () => recargarTelemetria(),
  )

  function seleccionarDispositivo(id: string): void {
    dispositivos.seleccionar(id)
  }

  onMounted(() => {
    void (async () => {
      await cargarDispositivos()
      if (
        dispositivos.seleccionadoId &&
        dispositivos.seleccionadoId !== idCargadoActualmente.value
      ) {
        await cargarHistorico(dispositivos.seleccionadoId)
      }
    })()
    conectarEnVivo()
    iniciarFallbackPolling()
  })

  watch(
    () => dispositivos.seleccionadoId,
    (nuevoId) => {
      logDebug('useTelemetryDashboard:watch:seleccionadoId', {
        nuevoId,
        idCargadoActualmente: idCargadoActualmente.value,
        seraCargar: nuevoId && nuevoId !== idCargadoActualmente.value,
      })

      if (nuevoId && nuevoId !== idCargadoActualmente.value) {
        logInfo('useTelemetryDashboard:cargarHistorico_gatillado', {
          dispositivo: nuevoId,
          anterior: idCargadoActualmente.value,
        })
        void cargarHistorico(nuevoId)
      }
    },
  )

  onUnmounted(() => {
    detenerFallbackPolling()
    desconectar()
  })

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
