import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue'

import { EDAD_LECTURA_OBSOLETA_MS, EDAD_LECTURA_TICK_MS } from '@/shared/config/constants'
import { esObsoleto, formatearEdadRelativa, formatearFecha } from '@/shared/utils/format'

/**
 * Composable que maneja el cálculo dinámico de edad relativa de una lectura de telemetría.
 *
 * Mantiene un timer que se actualiza cada `EDAD_LECTURA_TICK_MS` (1 segundo), permitiendo que
 * los textos de "edad" se refresquen en tiempo real sin depender de re-renders forzados del
 * componente padre. El timer se limpia automáticamente al desmontar.
 *
 * @param fuenteRegistradoEn - Ref, getter o valor plano del timestamp ISO de la lectura
 *   (ej. `() => props.instantanea?.registrado_en` o `() => props.resumenNodo?.registrado_en`).
 * @returns Objeto con tres computeds: `edadTexto` (string de edad relativa, ej. "hace 2 min"),
 *   `obsoleto` (boolean si supera el umbral, por defecto `EDAD_LECTURA_OBSOLETA_MS`), `fechaLectura` (string formateado
 *   de fecha/hora legible).
 *
 * Uso:
 * ```vue
 * import { useEdadLectura } from '@/shared/composables/useEdadLectura'
 *
 * const { edadTexto, obsoleto, fechaLectura } = useEdadLectura(
 *   () => props.instantanea?.registrado_en
 * )
 * ```
 */
export function useEdadLectura(
  fuenteRegistradoEn: MaybeRefOrGetter<string | null | undefined>,
  umbralObsoletaMs: MaybeRefOrGetter<number> = EDAD_LECTURA_OBSOLETA_MS,
): {
  edadTexto: ComputedRef<string>
  obsoleto: ComputedRef<boolean>
  fechaLectura: ComputedRef<string>
} {
  const now = ref(new Date())
  let timerId: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    timerId = setInterval(() => {
      now.value = new Date()
    }, EDAD_LECTURA_TICK_MS)
  })

  onUnmounted(() => {
    if (timerId !== null) {
      clearInterval(timerId)
      timerId = null
    }
  })

  const edadTexto = computed(() =>
    formatearEdadRelativa(toValue(fuenteRegistradoEn) ?? null, now.value),
  )

  const obsoleto = computed(() =>
    esObsoleto(toValue(fuenteRegistradoEn) ?? null, now.value, toValue(umbralObsoletaMs)),
  )

  const fechaLectura = computed(() => formatearFecha(toValue(fuenteRegistradoEn) ?? null))

  return { edadTexto, obsoleto, fechaLectura }
}
