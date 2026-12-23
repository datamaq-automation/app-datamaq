import { onBeforeUnmount, ref } from 'vue'

import type { AvisoConversacion } from '@/core/types/asistencia'
import { useAvisosAsistencia } from '@/features/asistencia/composables/useAvisosAsistencia'

/** Mantiene al día una conversación abierta, sin que una respuesta vieja pise un envío reciente. */
export function useHiloEnVivo<T>(opciones: {
  pedir: () => Promise<T>
  aplicar: (recibido: T) => void
  /** Hay una conversación a la vista en la que puede escribir otra persona. */
  activo: () => boolean
  esDeEsta: (aviso: AvisoConversacion) => boolean
}) {
  /** Se supo que podía haber algo nuevo y no se pudo traer. */
  const huboFalla = ref(false)
  let version = 0
  let consultando = false
  let repetir = false

  /** Lo que venía en camino pasa a ser viejo. */
  function invalidar(): void {
    version += 1
    huboFalla.value = false
  }
  /** `forzar`: lo que ya venía en camino puede ser anterior a lo que se busca. */
  async function refrescar(forzar = false): Promise<void> {
    if (consultando && !forzar) {
      // El aviso llegó con un pedido en camino, que pudo salir antes del cambio.
      repetir = true
      return
    }
    if (forzar) version += 1
    consultando = true
    const alPedir = version
    try {
      const recibido = await opciones.pedir()
      if (alPedir !== version) return
      invalidar()
      opciones.aplicar(recibido)
    } catch {
      if (alPedir === version) huboFalla.value = true
    } finally {
      consultando = false
      if (repetir) {
        repetir = false
        if (opciones.activo()) void refrescar()
      }
    }
  }
  useAvisosAsistencia({
    interesa: opciones.esDeEsta,
    buscar: () => {
      if (opciones.activo()) void refrescar()
    },
  })
  onBeforeUnmount(() => {
    invalidar()
    repetir = false
  })
  return { huboFalla, invalidar, refrescar }
}
