import { ref, watch, type Ref } from 'vue'

import type { ResumenProduccion } from '@/core/schemas/produccion'
import { obtenerResumenProduccion } from '@/core/services/produccionService'
import { logWarn } from '@/shared/utils/logger'

export function useProduccionMaquina(maquinaId: Ref<string>) {
  const resumen = ref<ResumenProduccion | null>(null)
  const fallo = ref(false)

  watch(
    maquinaId,
    async (id) => {
      resumen.value = null
      fallo.value = false
      try {
        const respuesta = await obtenerResumenProduccion(id)
        // Una respuesta atrasada de otra máquina no se muestra.
        if (id === maquinaId.value) resumen.value = respuesta
      } catch (err) {
        logWarn('produccion:error_cargar_resumen', {
          maquinaId: id,
          error: err instanceof Error ? err.message : String(err),
        })
        if (id === maquinaId.value) fallo.value = true
      }
    },
    { immediate: true },
  )

  return { resumen, fallo }
}
