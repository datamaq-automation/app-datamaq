import { ref } from 'vue'
import { describe, expect, it } from 'vitest'

import { usePowerChartInteraccion } from '@/features/telemetria/composables/usePowerChartInteraccion'
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import { crearLayoutGrafico } from '@/shared/charts/layout'
import { lecturaInstantanea } from '../fixtures'

function crearLectura(iso: string, totalW = 1000): LecturaConOrigen {
  return {
    ...lecturaInstantanea,
    registrado_en: iso,
    potencia_activa_total_W: totalW,
    origen: 'historico',
  }
}

describe('features/telemetria/composables/usePowerChartInteraccion', () => {
  const layout = crearLayoutGrafico({
    ancho: 600,
    alto: 260,
    paddingTop: 20,
    paddingBottom: 35,
    paddingLeft: 55,
    paddingRight: 20,
  })

  it('ordena lecturas cronológicamente y filtra dentro de la ventana temporal', () => {
    const rangoActivo = ref(1)
    const hasta = new Date('2026-08-17T12:00:00.000Z')
    const lecturas = [
      crearLectura('2026-08-17T11:45:00.000Z', 1200),
      crearLectura('2026-08-17T10:30:00.000Z', 900),
      crearLectura('2026-08-17T11:15:00.000Z', 1100),
    ]

    const { lecturasOrdenadas, lecturasVisibles, dominioTemporal, escalarX } =
      usePowerChartInteraccion({
        lecturas: () => lecturas,
        hasta: () => hasta,
        rangoActivo,
        layout,
      })

    expect(lecturasOrdenadas.value.map((l) => l.potencia_activa_total_W)).toEqual([900, 1100, 1200])
    expect(lecturasVisibles.value.map((l) => l.potencia_activa_total_W)).toEqual([1100, 1200])
    expect(dominioTemporal.value.tMax).toBe(hasta.getTime())
    expect(escalarX(hasta.getTime())).toBeCloseTo(layout.paddingLeft + layout.plotWidth, 5)
  })

  it('devuelve dominio vacío y lecturaActiva null cuando no hay lecturas', () => {
    const rangoActivo = ref(24)
    const { dominioTemporal, lecturasVisibles, lecturaActiva, posicionHoverX } =
      usePowerChartInteraccion({
        lecturas: () => [],
        hasta: () => null,
        rangoActivo,
        layout,
      })

    expect(dominioTemporal.value).toEqual({ tMin: 0, tMax: 0 })
    expect(lecturasVisibles.value).toEqual([])
    expect(lecturaActiva.value).toBeNull()
    expect(posicionHoverX.value).toBe(0)
  })
})
