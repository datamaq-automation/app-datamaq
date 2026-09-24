import { ref } from 'vue'

/**
 * Aviso singleton antes de un redirect automático (CU-6: planta ajena o inexistente).
 * Un solo mensaje global — `ToastAviso.vue` (montado una vez en `App.vue`) lo muestra.
 */
const mensaje = ref<string | null>(null)

/** Tiempo que se muestra el aviso antes de redirigir. */
export const DELAY_AVISO_REDIRECCION_MS = 900

export function useAvisoRedireccion() {
  function mostrar(texto: string): void {
    mensaje.value = texto
  }

  function limpiar(): void {
    mensaje.value = null
  }

  return { mensaje, mostrar, limpiar }
}
