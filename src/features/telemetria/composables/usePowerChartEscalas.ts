import { computed, type Ref } from 'vue'

import {
  esInstalacionMonofasica,
  tieneTiInstalado,
} from '@/features/telemetria/dominio/configuracionFases'
import {
  calcularMarcasXPotencia,
  calcularValorMaximoPotencia,
} from '@/features/telemetria/dominio/powerChartCalculos'
import { obtenerGranularidadMinutos } from '@/features/telemetria/dominio/ventanaTelemetria'
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import { nivelesLinealesY } from '@/shared/charts/escalas'
import type { crearLayoutGrafico } from '@/shared/charts/layout'
import { useEdadLectura } from '@/shared/composables/useEdadLectura'
import { EDAD_SIN_DATOS_NUEVOS_MS } from '@/shared/config/constants'
import { formatearPotencia } from '@/shared/utils/format'

export interface OpcionesPowerChartEscalas {
  lecturasVisibles: Ref<LecturaConOrigen[]>
  dominioTemporal: Ref<{ tMin: number; tMax: number }>
  escalarX: (timestampMs: number) => number
  layout: ReturnType<typeof crearLayoutGrafico>
  hasta: () => Date | null
  /** Ancho de la ventana: define cuánto abarca cada punto. */
  rangoHoras: () => number
  error?: () => string | null | undefined
  sinFases: () => boolean
  fasesConTi: () => string | null | undefined
  potenciaReferenciaW: () => number | null | undefined
  incluirUmbralesEnEscala: () => boolean
  umbralPuntaW: () => number | null | undefined
  umbralFueraPuntaW: () => number | null | undefined
  verTotal: Ref<boolean>
  verFaseR: Ref<boolean>
  verFaseS: Ref<boolean>
  verFaseT: Ref<boolean>
}

export function usePowerChartEscalas(opciones: OpcionesPowerChartEscalas) {
  const { layout, lecturasVisibles, dominioTemporal, escalarX } = opciones

  const tieneFaseR = computed(
    () => !opciones.sinFases() && tieneTiInstalado(opciones.fasesConTi(), 'R'),
  )
  const tieneFaseS = computed(
    () => !opciones.sinFases() && tieneTiInstalado(opciones.fasesConTi(), 'S'),
  )
  const tieneFaseT = computed(
    () => !opciones.sinFases() && tieneTiInstalado(opciones.fasesConTi(), 'T'),
  )

  const esMonofasico = computed(
    () => opciones.sinFases() || esInstalacionMonofasica(opciones.fasesConTi()),
  )

  const tieneDatos = computed(() => lecturasVisibles.value.length > 0)

  const indiceInicioVivo = computed(() =>
    lecturasVisibles.value.findIndex((l) => l.origen === 'vivo'),
  )
  const hayTramoVivo = computed(() => opciones.hasta() === null && indiceInicioVivo.value !== -1)

  const valorMaximo = computed(() =>
    calcularValorMaximoPotencia({
      lecturasVisibles: lecturasVisibles.value,
      potenciaReferenciaW: opciones.potenciaReferenciaW() ?? null,
      incluirUmbralesEnEscala: opciones.incluirUmbralesEnEscala(),
      umbralPuntaW: opciones.umbralPuntaW() ?? null,
      umbralFueraPuntaW: opciones.umbralFueraPuntaW() ?? null,
      verTotal: opciones.verTotal.value,
      verFaseR: opciones.verFaseR.value,
      verFaseS: opciones.verFaseS.value,
      verFaseT: opciones.verFaseT.value,
    }),
  )

  const nivelesY = computed(() => nivelesLinealesY(valorMaximo.value, layout, formatearPotencia))

  const marcasX = computed(() => {
    const { tMin, tMax } = dominioTemporal.value
    return calcularMarcasXPotencia(lecturasVisibles.value, tMin, tMax, escalarX)
  })

  function calcularY(valor: number | null): number {
    const v = valor ?? 0
    return layout.paddingTop + layout.plotHeight - (v / valorMaximo.value) * layout.plotHeight
  }

  const hayUmbrales = computed(() => {
    const punta = opciones.umbralPuntaW()
    const fueraPunta = opciones.umbralFueraPuntaW()
    return (punta != null && punta > 0) || (fueraPunta != null && fueraPunta > 0)
  })

  const ultimaLectura = computed(
    () => lecturasVisibles.value[lecturasVisibles.value.length - 1] ?? null,
  )

  const posicionVivoX = computed(() =>
    ultimaLectura.value ? escalarX(new Date(ultimaLectura.value.registrado_en).getTime()) : 0,
  )

  // Un punto lleva la hora de inicio de su tramo: se suma el tramo para no avisar con datos al día.
  const { edadTexto: edadUltimaLectura, obsoleto: sinDatosNuevos } = useEdadLectura(
    () => (opciones.hasta() === null ? (ultimaLectura.value?.registrado_en ?? null) : null),
    () => EDAD_SIN_DATOS_NUEVOS_MS + obtenerGranularidadMinutos(opciones.rangoHoras()) * 60_000,
  )
  const avisoSinDatosNuevos = computed(
    () => opciones.hasta() === null && tieneDatos.value && sinDatosNuevos.value,
  )

  const textoSinDatos = computed(() =>
    opciones.error?.() ? 'No se pudieron cargar los datos' : 'Sin datos',
  )

  return {
    tieneFaseR,
    tieneFaseS,
    tieneFaseT,
    esMonofasico,
    tieneDatos,
    indiceInicioVivo,
    hayTramoVivo,
    valorMaximo,
    nivelesY,
    marcasX,
    calcularY,
    hayUmbrales,
    ultimaLectura,
    posicionVivoX,
    edadUltimaLectura,
    avisoSinDatosNuevos,
    textoSinDatos,
  }
}
