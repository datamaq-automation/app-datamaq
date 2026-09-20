import { ref } from 'vue'

import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { logError, logInfo } from '@/shared/utils/logger'

/**
 * Composable que orquesta la carga de catálogo de dispositivos y datos históricos vía REST.
 */
export function useDeviceDataLoader() {
  const dispositivos = useDispositivosStore()
  const telemetria = useTelemetriaStore()

  const idCargadoActualmente = ref<string | null>(null)

  async function cargarDispositivos(): Promise<void> {
    await Promise.all([dispositivos.cargarCatalogo(), dispositivos.cargarPlantas()])
  }

  async function cargarHistorico(deviceId: string, forzar = false): Promise<void> {
    const startTime = performance.now()
    logInfo('deviceDataLoader:cargarHistorico_inicio', {
      dispositivo: deviceId,
      forzar,
      timestamp: new Date().toISOString(),
    })

    idCargadoActualmente.value = deviceId
    try {
      await Promise.allSettled([
        telemetria.cargarUltima(deviceId),
        telemetria.cargarInstantaneas(deviceId, telemetria.ventanaHorasActiva, forzar),
        telemetria.cargarInstantaneasHistograma(deviceId),
        telemetria.cargarEnergiasAgregadas(deviceId, 'day', 30),
        telemetria.cargarDiagnosticoFasorial(deviceId),
      ])

      logInfo('deviceDataLoader:cargarHistorico_fin', {
        dispositivo: deviceId,
        duracion_ms: Math.round(performance.now() - startTime),
      })

      if (telemetria.error?.toLowerCase().includes('dispositivo_no_encontrado')) {
        dispositivos.deseleccionarSiInvalido(deviceId)
      }
    } catch (err) {
      logError('deviceDataLoader:cargarHistorico_error', {
        dispositivo: deviceId,
        error: String(err),
        duracion_ms: Math.round(performance.now() - startTime),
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
