import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import type { ContextoConversacion } from '@/core/types/asistencia'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const ANCHO_MINIMO = '(min-width: 1024px)'
/** Ahí la conversación ya es la pantalla. */
const RUTAS_SIN_PANEL: readonly unknown[] = [
  'login',
  'asistencia',
  'asistencia-caso',
  'asistencia-conversacion',
]

/** Cuándo se muestra el chat de escritorio y desde qué planta o equipo se escribe. */
export function usePanelAsistencia() {
  const auth = useAuthStore()
  const store = useAsistenciaStore()
  const dispositivos = useDispositivosStore()
  const route = useRoute()

  const consulta = typeof window.matchMedia === 'function' ? window.matchMedia(ANCHO_MINIMO) : null
  const entra = ref(consulta?.matches ?? false)
  const alCambiar = (e: MediaQueryListEvent) => (entra.value = e.matches)
  onMounted(() => consulta?.addEventListener('change', alCambiar))
  onBeforeUnmount(() => consulta?.removeEventListener('change', alCambiar))

  /** El superadmin contesta desde Chatwoot. */
  const corresponde = computed(
    () => auth.estaAutenticado && auth.rol !== null && !auth.esSuperAdmin && entra.value,
  )
  watch(
    corresponde,
    (si) => {
      if (si) void store.consultarInicio()
    },
    { immediate: true },
  )

  const panelVisible = computed(
    () => corresponde.value && store.inicio !== null && !RUTAS_SIN_PANEL.includes(route.name),
  )
  const contextoPanel = computed<ContextoConversacion>(() => {
    const { plantaId, dispositivoId } = route.params ?? {}
    const planta =
      typeof plantaId === 'string' ? dispositivos.plantaPorSlugOId(plantaId)?.id : undefined
    return {
      ...(planta && { planta_id: planta }),
      ...(typeof dispositivoId === 'string' && { dispositivo_id: dispositivoId }),
    }
  })
  return { panelVisible, contextoPanel }
}
