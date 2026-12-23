import { ref } from 'vue'
import { describe, expect, it } from 'vitest'

import { usePowerChartEscalas } from '@/features/telemetria/composables/usePowerChartEscalas'
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import { crearLayoutGrafico } from '@/shared/charts/layout'
import { lecturaInstantanea } from '../fixtures'

describe('features/telemetria/composables/usePowerChartEscalas', () => {
  const layout = crearLayoutGrafico({
    ancho: 600,
    alto: 260,
    paddingTop: 20,
    paddingBottom: 35,
    paddingLeft: 55,
    paddingRight: 20,
  })

  it('calcula visibilidad de fases, monofásico, umbrales y tramo vivo', () => {
    const lecturas = ref<LecturaConOrigen[]>([
      { ...lecturaInstantanea, potencia_activa_total_W: 2500, origen: 'vivo' },
    ])
    const dominioTemporal = ref({ tMin: 0, tMax: 1000 })

    const escalas = usePowerChartEscalas({
      lecturasVisibles: lecturas,
      dominioTemporal,
      escalarX: () => 250,
      layout,
      hasta: () => null,
      rangoHoras: () => 24,
      sinFases: () => false,
      fasesConTi: () => 'R',
      potenciaReferenciaW: () => null,
      incluirUmbralesEnEscala: () => false,
      umbralPuntaW: () => 5000,
      umbralFueraPuntaW: () => null,
      verTotal: ref(true),
      verFaseR: ref(false),
      verFaseS: ref(false),
      verFaseT: ref(false),
    })

    expect(escalas.esMonofasico.value).toBe(true)
    expect(escalas.tieneFaseR.value).toBe(true)
    expect(escalas.tieneFaseS.value).toBe(false)
    expect(escalas.tieneDatos.value).toBe(true)
    expect(escalas.hayTramoVivo.value).toBe(true)
    expect(escalas.hayUmbrales.value).toBe(true)
    expect(escalas.posicionVivoX.value).toBe(250)
    expect(escalas.calcularY(0)).toBe(layout.paddingTop + layout.plotHeight)
  })
})
