import { ref, computed } from 'vue'
import { obtenerEstadoNotificador } from '@/core/services/tuya.service'
import type { NotificadorEstado } from '@/core/schemas/notificadorSchema'

export function useTuyaNotificador(plantaId: string | null) {
  const estado = ref<NotificadorEstado | null>(null)
  const cargando = ref(false)
  const error = ref<string | null>(null)

  const cargar = async (id?: string | null) => {
    const target = id ?? plantaId
    if (!target) {
      estado.value = null
      return
    }

    cargando.value = true
    error.value = null

    try {
      estado.value = await obtenerEstadoNotificador(target)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Error desconocido'
      estado.value = null
    } finally {
      cargando.value = false
    }
  }

  const puedeDesconectar = computed(() => {
    return estado.value && estado.value.porcentajeUso > 85
  })

  return {
    estado,
    cargando,
    error,
    cargar,
    puedeDesconectar,
  }
}
