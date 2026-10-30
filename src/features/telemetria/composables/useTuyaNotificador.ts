import { ref, computed } from 'vue'
import { obtenerEstadoNotificador } from '@/core/services/tuya.service'
import type { NotificadorEstado } from '@/core/schemas/notificadorSchema'

/**
 * Flag apagado por defecto (#97): el GET del backend publica comandos MQTT a la alarma sonora
 * (#98). Sin `VITE_FEATURE_TUYA_NOTIFICADOR=true` no se llama al notificador.
 */
function notificadorHabilitado(): boolean {
  return import.meta.env.VITE_FEATURE_TUYA_NOTIFICADOR === 'true'
}

export function useTuyaNotificador(plantaId: string | null) {
  const estado = ref<NotificadorEstado | null>(null)
  const cargando = ref(false)
  const error = ref<string | null>(null)
  const habilitado = computed(() => notificadorHabilitado())

  const cargar = async (id?: string | null) => {
    const target = id ?? plantaId
    if (!notificadorHabilitado() || !target) {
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
    habilitado,
    cargar,
    puedeDesconectar,
  }
}
