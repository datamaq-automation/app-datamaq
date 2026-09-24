import { ref, watch, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { leerVentanaDeQuery, ventanaAQuery } from '@/features/telemetria/dominio/ventanaUrl'

interface Opciones {
  /** Se llama cuando la ventana cambia desde la URL (Atrás, enlace pegado, edición a mano). */
  alCambiarDesdeUrl: () => void
}

/**
 * Ventana temporal del gráfico de potencia sincronizada con la URL (`?periodo=`, `?conta=`), para
 * que un enlace abra exactamente ese período. Las refs son el estado de trabajo (los handlers del
 * Dashboard las leen enseguida de cambiarlas; `router.replace` es asíncrono) y la URL, su reflejo.
 * Siempre `replace`, igual que la selección de dispositivo/nodo: ◀ ▶ no llenan el historial.
 */
export function useVentanaTemporalUrl({ alCambiarDesdeUrl }: Opciones): {
  rangoPotencia: Ref<number>
  hastaPotencia: Ref<Date | null>
} {
  const route = useRoute()
  const router = useRouter()

  const inicial = leerVentanaDeQuery(route.query, Date.now())
  const rangoPotencia = ref(inicial.horas)
  const hastaPotencia = ref<Date | null>(inicial.hasta)

  function escribirEnUrl(): void {
    const query: Record<string, unknown> = { ...route.query }
    delete query.periodo
    delete query.conta
    Object.assign(query, ventanaAQuery(rangoPotencia.value, hastaPotencia.value))
    if (query.periodo === route.query.periodo && query.conta === route.query.conta) return
    void router.replace({ query: query as Record<string, string> })
  }

  if (inicial.invalida) escribirEnUrl()

  watch([rangoPotencia, hastaPotencia], escribirEnUrl)

  watch(
    () => [route.query.periodo, route.query.conta] as const,
    ([periodo, conta]) => {
      const leida = leerVentanaDeQuery({ periodo, conta }, Date.now())
      const igual =
        leida.horas === rangoPotencia.value &&
        (leida.hasta?.getTime() ?? null) === (hastaPotencia.value?.getTime() ?? null)
      if (igual) {
        if (leida.invalida) escribirEnUrl()
        return
      }
      rangoPotencia.value = leida.horas
      hastaPotencia.value = leida.hasta
      alCambiarDesdeUrl()
    },
  )

  return { rangoPotencia, hastaPotencia }
}
