import { onBeforeUnmount, onMounted, reactive, type Ref } from 'vue'

import {
  crearLayoutGrafico,
  type ConfigLayoutGrafico,
  type LayoutGrafico,
} from '@/shared/charts/layout'

/**
 * Layout que sigue el tamaño en píxeles del contenedor. Con el `viewBox` igual al tamaño real, el
 * SVG no se deforma y los rótulos se leen igual en 360 que en 1440 px. Sin `ResizeObserver` o con el
 * contenedor oculto (0 px) conserva el tamaño de `config`.
 */
export function useLayoutAdaptable(
  config: ConfigLayoutGrafico,
  contenedor: Ref<HTMLElement | null>,
): LayoutGrafico {
  const layout = reactive(crearLayoutGrafico(config))
  let observador: ResizeObserver | null = null

  onMounted(() => {
    if (typeof ResizeObserver === 'undefined' || !contenedor.value) return
    observador = new ResizeObserver(([entrada]) => {
      const { width, height } = entrada?.contentRect ?? { width: 0, height: 0 }
      if (width <= 0 || height <= 0) return
      Object.assign(
        layout,
        crearLayoutGrafico({ ...config, ancho: Math.round(width), alto: Math.round(height) }),
      )
    })
    observador.observe(contenedor.value)
  })
  onBeforeUnmount(() => observador?.disconnect())

  return layout
}
