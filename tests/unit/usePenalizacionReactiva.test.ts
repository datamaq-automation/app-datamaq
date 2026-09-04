import { nextTick, ref } from 'vue'
import { describe, expect, it } from 'vitest'

import type { TelemetriaLatest } from '@/core/types/telemetria'
import { usePenalizacionReactiva } from '@/features/telemetria/composables/usePenalizacionReactiva'
import {
  MUESTRAS_PARA_APAGAR,
  MUESTRAS_PARA_ENCENDER,
} from '@/features/telemetria/dominio/penalizacionReactiva'

import { acumuladoEnergia, analiticaValida, lecturaInstantanea } from '../fixtures'

/** Cada lectura es un objeto nuevo, tal como lo reconstruye el store en cada mensaje. */
function latest(conAnalitica: boolean): TelemetriaLatest {
  return {
    device_id: 'dev-1',
    instantanea: {
      ...lecturaInstantanea,
      analitica: conAnalitica ? { ...analiticaValida } : null,
    },
    energia: acumuladoEnergia,
  }
}

describe('features/telemetria/composables/usePenalizacionReactiva', () => {
  it('enciende sólo tras muestras positivas sostenidas y apaga tras negativas sostenidas', () => {
    const ultima = ref<TelemetriaLatest | null>(null)
    const { visible, datos } = usePenalizacionReactiva(
      () => ultima.value,
      () => 'dev-1',
    )

    expect(visible.value).toBe(false)

    for (let i = 0; i < MUESTRAS_PARA_ENCENDER - 1; i += 1) ultima.value = latest(true)
    expect(visible.value).toBe(false)

    ultima.value = latest(true)
    expect(visible.value).toBe(true)
    expect(datos.value?.penalizacion_estimada_ars).toBe(analiticaValida.penalizacion_estimada_ars)

    // Lecturas idénticas sin analítica: aunque el veredicto repetido sea el mismo `null`, cada
    // lectura cuenta como una muestra negativa.
    for (let i = 0; i < MUESTRAS_PARA_APAGAR - 1; i += 1) ultima.value = latest(false)
    expect(visible.value).toBe(true)
    expect(datos.value).not.toBeNull()

    ultima.value = latest(false)
    expect(visible.value).toBe(false)
    expect(datos.value).toBeNull()
  })

  it('reinicia el veredicto al cambiar de dispositivo', async () => {
    const ultima = ref<TelemetriaLatest | null>(null)
    const dispositivoId = ref<string | null>('dev-1')
    const { visible } = usePenalizacionReactiva(
      () => ultima.value,
      () => dispositivoId.value,
    )

    for (let i = 0; i < MUESTRAS_PARA_ENCENDER; i += 1) ultima.value = latest(true)
    expect(visible.value).toBe(true)

    dispositivoId.value = 'dev-2'
    await nextTick()
    expect(visible.value).toBe(false)
  })
})
