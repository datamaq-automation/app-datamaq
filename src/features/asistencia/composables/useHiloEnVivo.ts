import { onBeforeUnmount, ref } from 'vue'

import { useConsultaPeriodica } from '@/features/asistencia/composables/useConsultaPeriodica'

/** Mantiene al día una conversación abierta, sin que una consulta vieja pise un envío reciente. */
export function useHiloEnVivo<T>(opciones: {
  pedir: () => Promise<T>
  aplicar: (recibido: T) => void
  /** Si no, no se consulta cada 30 s. */
  activo: () => boolean
}) {
  const fallasSeguidas = ref(0)
  let version = 0
  let consultando = false

  /** Lo que venía en camino pasa a ser viejo. */
  function invalidar(): void {
    version += 1
    fallasSeguidas.value = 0
  }
  /** `forzar`: lo que ya venía en camino puede ser anterior a lo que se busca. */
  async function refrescar(forzar = false): Promise<void> {
    if (consultando && !forzar) return
    if (forzar) version += 1
    consultando = true
    const alPedir = version
    try {
      const recibido = await opciones.pedir()
      if (alPedir !== version) return
      invalidar()
      opciones.aplicar(recibido)
    } catch {
      if (alPedir === version) fallasSeguidas.value += 1
    } finally {
      consultando = false
    }
  }
  useConsultaPeriodica(() => {
    if (opciones.activo()) void refrescar()
  })
  onBeforeUnmount(invalidar)
  return { fallasSeguidas, invalidar, refrescar }
}
