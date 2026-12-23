import { computed, ref, toValue, watch, type MaybeRefOrGetter, type WritableComputedRef } from 'vue'

import { PLEGADO_STORAGE_PREFIJO } from '@/shared/config/constants'

/**
 * Abierto o cerrado de una sección, recordado en el navegador. Mientras la persona no lo toque
 * rige `porDefecto`, que puede cambiar con la pantalla o el rol.
 */
export function usePlegadoRecordado(
  clave: MaybeRefOrGetter<string>,
  porDefecto: MaybeRefOrGetter<boolean>,
): WritableComputedRef<boolean> {
  const elegido = ref<string | null>(null)

  watch(
    () => PLEGADO_STORAGE_PREFIJO + toValue(clave),
    (llave) => {
      try {
        elegido.value = localStorage.getItem(llave)
      } catch {
        elegido.value = null // almacenamiento bloqueado: rige el valor por defecto
      }
    },
    { immediate: true },
  )

  return computed({
    get: () => (elegido.value === null ? toValue(porDefecto) : elegido.value === 'abierto'),
    set: (abierto) => {
      elegido.value = abierto ? 'abierto' : 'cerrado'
      try {
        localStorage.setItem(PLEGADO_STORAGE_PREFIJO + toValue(clave), elegido.value)
      } catch {
        // Sin almacenamiento la elección vale hasta recargar.
      }
    },
  })
}
