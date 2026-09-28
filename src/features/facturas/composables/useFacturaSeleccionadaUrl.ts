import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { PeriodoFacturaSchema } from '@/core/schemas/facturas'

/**
 * Período de la factura abierta en detalle, en la query `factura` (`docs/parametros-url.md`; no
 * `periodo`, que en el Dashboard es el ancho de ventana). Abrir es navegar (`push`: ◀ del navegador
 * cierra el detalle); ◀ ▶ del panel y cerrar usan `replace` para no llenar el historial.
 */
export function useFacturaSeleccionadaUrl() {
  const route = useRoute()
  const router = useRouter()

  const seleccionado = computed<string | null>(() => {
    const valor = route.query.factura
    return typeof valor === 'string' && PeriodoFacturaSchema.safeParse(valor).success ? valor : null
  })

  /** Hay `factura` en la URL, sea válida o no (para limpiarla si no corresponde a nada). */
  const presenteEnUrl = computed(() => route.query.factura !== undefined)

  function seleccionar(periodo: string): void {
    void router.push({ query: { ...route.query, factura: periodo } })
  }

  function mover(periodo: string): void {
    void router.replace({ query: { ...route.query, factura: periodo } })
  }

  function cerrar(): void {
    const resto = { ...route.query }
    delete resto.factura
    void router.replace({ query: resto })
  }

  return { seleccionado, presenteEnUrl, seleccionar, mover, cerrar }
}
