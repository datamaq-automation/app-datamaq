import { ref, shallowRef, type Ref } from 'vue'

export interface EstadoApi<T> {
  datos: Ref<T | null>
  cargando: Ref<boolean>
  error: Ref<string | null>
  ejecutar: () => Promise<T | null>
}

/** Composable genérico de estado asincrónico (loading/error). */
export function useApi<T>(fn: () => Promise<T>): EstadoApi<T> {
  const datos = shallowRef<T | null>(null)
  const cargando = ref(false)
  const error = ref<string | null>(null)

  async function ejecutar(): Promise<T | null> {
    cargando.value = true
    error.value = null
    try {
      datos.value = await fn()
      return datos.value
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Error desconocido'
      return null
    } finally {
      cargando.value = false
    }
  }

  return { datos, cargando, error, ejecutar }
}
