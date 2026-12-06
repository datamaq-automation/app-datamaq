import { computed, ref, type Ref } from 'vue'

import { formatearTituloPotencia } from '@/features/telemetria/dominio/dashboardNiveles'
import {
  desplazarVentana,
  type DireccionDesplazamiento,
} from '@/features/telemetria/dominio/navegacionTemporal'
import { tituloEnergia as calcularTituloEnergia } from '@/features/telemetria/dominio/tituloEnergia'
import type { EnergiaAgregada } from '@/core/types/telemetria'
import { logDebug } from '@/shared/utils/logger'

interface OpcionesVentanaDashboard {
  rangoPotencia: Ref<number>
  hastaPotencia: Ref<Date | null>
  dispositivoSeleccionadoId: () => string | null
  energiasAgregadas: () => EnergiaAgregada[]
  datosDesdeEnergias: () => Date | null
  cargarInstantaneas: (
    deviceId: string,
    horas: number,
    silencioso: boolean,
    hasta: Date | null,
  ) => Promise<void>
  cargarEnergiasAgregadas: (
    deviceId: string,
    granularidad: 'day' | 'month',
    dias: number,
  ) => Promise<void>
}

export function useDashboardVentana(opts: OpcionesVentanaDashboard) {
  const rangoEnergia = ref<'30d' | '12m'>('30d')

  const tituloPotencia = computed(() =>
    formatearTituloPotencia(opts.hastaPotencia.value, opts.rangoPotencia.value),
  )

  const tituloEnergia = computed(() =>
    calcularTituloEnergia(rangoEnergia.value, opts.energiasAgregadas(), opts.datosDesdeEnergias()),
  )

  async function recargarPotenciaDispositivo(): Promise<void> {
    const id = opts.dispositivoSeleccionadoId()
    if (id) {
      await opts.cargarInstantaneas(id, opts.rangoPotencia.value, false, opts.hastaPotencia.value)
    }
  }

  async function alCambiarRangoPotencia(horas: number): Promise<void> {
    logDebug('dashboard:cambio_rango_potencia', {
      deviceId: opts.dispositivoSeleccionadoId(),
      rangoAnterior: opts.rangoPotencia.value,
      nuevoRango: horas,
    })
    opts.rangoPotencia.value = horas
    await recargarPotenciaDispositivo()
  }

  async function alDesplazarVentana(direccion: DireccionDesplazamiento): Promise<void> {
    opts.hastaPotencia.value = desplazarVentana(
      opts.hastaPotencia.value,
      opts.rangoPotencia.value,
      direccion,
      Date.now(),
    )
    logDebug('dashboard:desplazar_ventana_potencia', {
      direccion,
      hasta: opts.hastaPotencia.value?.toISOString() ?? 'vivo',
    })
    await recargarPotenciaDispositivo()
  }

  async function alVolverAhora(): Promise<void> {
    opts.hastaPotencia.value = null
    await recargarPotenciaDispositivo()
  }

  async function alCambiarRangoEnergia(rango: '30d' | '12m', dias: number): Promise<void> {
    rangoEnergia.value = rango
    const id = opts.dispositivoSeleccionadoId()
    if (id) {
      const granularidad = rango === '12m' ? 'month' : 'day'
      await opts.cargarEnergiasAgregadas(id, granularidad, dias)
    }
  }

  return {
    rangoEnergia,
    tituloPotencia,
    tituloEnergia,
    recargarPotenciaDispositivo,
    alCambiarRangoPotencia,
    alDesplazarVentana,
    alVolverAhora,
    alCambiarRangoEnergia,
  }
}
