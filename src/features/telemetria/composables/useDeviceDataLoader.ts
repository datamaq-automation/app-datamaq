import { ref } from 'vue'

import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { logDebug, logError } from '@/shared/utils/logger'

/**
 * Composable que orquesta la carga de catálogo de dispositivos y datos históricos vía REST.
 */
export function useDeviceDataLoader() {
  const dispositivos = useDispositivosStore()
  const telemetria = useTelemetriaStore()

  const idCargadoActualmente = ref<string | null>(null)

  async function cargarDispositivos(plantaId?: string): Promise<void> {
    await Promise.all([dispositivos.cargarCatalogo(plantaId), dispositivos.cargarPlantas()])
  }

  async function cargarHistorico(deviceId: string, forzar = false): Promise<void> {
    const inicio = performance.now()
    logDebug('telemetria:historico_inicio', {
      dispositivo: deviceId,
      forzar,
      ventanaHoras: telemetria.ventanaHorasActiva,
    })

    idCargadoActualmente.value = deviceId
    try {
      await Promise.allSettled([
        telemetria.cargarUltima(deviceId),
        // Conserva la posición de la ventana: cambiar de equipo en modo histórico mantiene el
        // período (comparar el mismo turno entre equipos).
        telemetria.cargarInstantaneas(
          deviceId,
          telemetria.ventanaHorasActiva,
          forzar,
          telemetria.hastaActiva,
        ),
        telemetria.cargarInstantaneasHistograma(deviceId),
        telemetria.cargarEnergiasAgregadas(deviceId, 'day', 30),
        telemetria.cargarDiagnosticoFasorial(deviceId),
      ])

      const duracionMs = performance.now() - inicio
      logDebug('telemetria:historico_completado', {
        dispositivo: deviceId,
        duracionMs: Math.round(duracionMs),
        hayError: !!telemetria.error,
      })

      if (telemetria.error?.toLowerCase().includes('dispositivo_no_encontrado')) {
        dispositivos.deseleccionarSiInvalido(deviceId)
      }
    } catch (err) {
      logError('telemetria:historico_error', {
        dispositivo: deviceId,
        error: String(err),
        duracionMs: Math.round(performance.now() - inicio),
      })
      throw err
    }
  }

  async function recargarTelemetria(deviceId?: string): Promise<void> {
    const targetId = deviceId ?? dispositivos.seleccionado?.id
    if (targetId) {
      await cargarHistorico(targetId, true)
    }
  }

  return {
    idCargadoActualmente,
    cargarDispositivos,
    cargarHistorico,
    recargarTelemetria,
  }
}
