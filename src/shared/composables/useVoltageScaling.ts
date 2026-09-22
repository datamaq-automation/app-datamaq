import { computed, type ComputedRef } from 'vue'

export interface RangoVoltaje {
  minimo: number
  maximo: number
  nominal: number
  tolerancia_pct: number
}

/**
 * Calcula el rango de visualización de un gauge de voltaje según nivel y nominal.
 *
 * @param nivel_tension - Nivel de tensión (BT|MT) o null para legacy
 * @param tension_nominal_fase_V - Tensión nominal fase-neutro en voltios, o null para legacy
 * @returns RangoVoltaje con min/max para escala del gauge
 *
 * Lógica:
 * - Si hay nominal, usar ±10% alrededor de ella
 * - Si no hay nominal, fallback a 220V BT (legacy)
 * - Tolerancia típica: ±10% según IEC 60038
 */
export function calcularRangoVoltaje(
  nivel_tension: 'BT' | 'MT' | null | undefined,
  tension_nominal_fase_V: number | null | undefined,
): RangoVoltaje {
  const nominal = tension_nominal_fase_V ?? 220
  const tolerancia = nominal * 0.1 // ±10%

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
 * @param nivel_tension - Reactive ref o value del nivel (BT|MT)
 * @param tension_nominal_fase_V - Reactive ref o value de la tensión nominal
 * @returns Objeto con computed: rango, minimo, maximo, nominal
 *
 * Uso:
 * ```vue
 * const { rango, minimo, maximo, nominal } = useVoltageScaling(
 *   instantanea.value?.nivel_tension,
 *   instantanea.value?.tension_nominal_fase_V
 * )
 * ```
 */
export function useVoltageScaling(
  nivel_tension: 'BT' | 'MT' | null | undefined,
  tension_nominal_fase_V: number | null | undefined,
): {
  rango: ComputedRef<RangoVoltaje>
  minimo: ComputedRef<number>
  maximo: ComputedRef<number>
  nominal: ComputedRef<number>
} {
  const rango = computed(() => calcularRangoVoltaje(nivel_tension, tension_nominal_fase_V))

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
