import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue'

export interface RangoVoltaje {
  minimo: number
  maximo: number
  nominal: number
  tolerancia_pct: number
}

/**
 * Calcula el rango de visualización de un gauge de voltaje a partir del nominal aplicable.
 *
 * @param tensionNominalAplicable - Nominal de tensión en voltios (compuesta o fase-neutro según
 *   la magnitud canónica del nodo), o null/undefined para fallback legacy.
 * @returns RangoVoltaje con min/max para escala del gauge (±10%, IEC 60038).
 */
export function calcularRangoVoltaje(
  tensionNominalAplicable: number | null | undefined,
): RangoVoltaje {
  const nominal = tensionNominalAplicable ?? 220
  const tolerancia = nominal * 0.1

  return {
    nominal,
    minimo: nominal - tolerancia,
    maximo: nominal + tolerancia,
    tolerancia_pct: 10,
  }
}

/**
 * Composable para manejo dinámico de escalado de voltaje en gauges.
 *
 * @param fuenteNominal - Ref, getter o valor plano del nominal aplicable en voltios.
 * @returns Objeto con computed: rango, minimo, maximo, nominal.
 *
 * Uso:
 * ```vue
 * const { rango, minimo, maximo, nominal } = useVoltageScaling(
 *   () => instantanea.value?.tension_nominal_fase_V,
 * )
 * ```
 */
export function useVoltageScaling(
  fuenteNominal: MaybeRefOrGetter<number | null | undefined>,
): {
  rango: ComputedRef<RangoVoltaje>
  minimo: ComputedRef<number>
  maximo: ComputedRef<number>
  nominal: ComputedRef<number>
} {
  const rango = computed(() => calcularRangoVoltaje(toValue(fuenteNominal)))

  const minimo = computed(() => rango.value.minimo)
  const maximo = computed(() => rango.value.maximo)
  const nominal = computed(() => rango.value.nominal)

  return {
    rango,
    minimo,
    maximo,
    nominal,
  }
}
