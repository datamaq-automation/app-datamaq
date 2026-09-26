import { computed, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'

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
 *
 * `plantaId` (de la ruta `/plantas/:plantaId/…`) acota el catálogo a esa planta; cambiarla recarga
 * el catálogo. Sin planta (`null`) se pide el de toda la organización.
 */
export function useTelemetryDashboard(plantaId: Ref<string | null> = ref(null)) {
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
    // En modo histórico (D5) la ventana es un período del pasado: el fallback no la refresca.
    () => !!dispositivos.seleccionadoId && !telemetria.modoHistorico,
    () => recargarTelemetria(),
  )

  function seleccionarDispositivo(id: string): void {
    dispositivos.seleccionar(id)
  }

  async function cargarCatalogoEHistorico(): Promise<void> {
    await cargarDispositivos(plantaId.value ?? undefined)
    if (dispositivos.seleccionadoId && dispositivos.seleccionadoId !== idCargadoActualmente.value) {
      await cargarHistorico(dispositivos.seleccionadoId)
    }
  }

  onMounted(() => {
    void cargarCatalogoEHistorico()
    conectarEnVivo()
    iniciarFallbackPolling()
  })

  watch(plantaId, (nueva, anterior) => {
    if (nueva === anterior) return
    logInfo('telemetria:planta_cambiada', { planta: nueva ?? '(organización)' })
    void cargarCatalogoEHistorico()
  })

  watch(
    () => dispositivos.seleccionadoId,
    (nuevoId) => {
      if (nuevoId && nuevoId !== idCargadoActualmente.value) {
        logDebug('telemetria:dispositivo_historico_cargando', {
          dispositivo: nuevoId,
          anterior: idCargadoActualmente.value ?? '(ninguno)',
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
