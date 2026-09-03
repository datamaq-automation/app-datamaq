import { ref, type Ref } from 'vue'

import type { LayoutGrafico } from '@/shared/charts/layout'

/**
 * Composable que encapsula la lógica de interacción de cursor (mouse y touch) para gráficos SVG.
 */
export function useHoverGrafico(
  layout: Ref<LayoutGrafico> | LayoutGrafico,
  resolverIndice: (svgX: number) => number | null,
) {
  const indiceHover = ref<number | null>(null)

  function obtenerLayout(): LayoutGrafico {
    return 'value' in layout ? layout.value : layout
  }

  function resolverX(clientX: number, target: EventTarget | null): number | null {
    const svg = target as SVGSVGElement | null
    if (!svg || typeof svg.getBoundingClientRect !== 'function') {
      return null
    }
    const l = obtenerLayout()
    const rect = svg.getBoundingClientRect()
    const width = rect.width > 0 ? rect.width : l.ancho
    const svgX = ((clientX - rect.left) / width) * l.ancho

    if (svgX < l.paddingLeft || svgX > l.ancho - l.paddingRight) {
      return null
    }
    return svgX
  }

  function alMoverMouse(evento: MouseEvent): void {
    const svgX = resolverX(evento.clientX, evento.currentTarget || evento.target)
    if (svgX === null) {
      indiceHover.value = null
      return
    }
    indiceHover.value = resolverIndice(svgX)
  }

  function alMoverTouch(evento: TouchEvent): void {
    const touch = evento.touches[0]
    if (!touch) {
      indiceHover.value = null
      return
    }
    const svgX = resolverX(touch.clientX, evento.currentTarget || evento.target)
    if (svgX === null) {
      indiceHover.value = null
      return
    }
    indiceHover.value = resolverIndice(svgX)
  }

  function alSalirMouse(): void {
    indiceHover.value = null
  }

  return {
    indiceHover,
    alMoverMouse,
    alMoverTouch,
    alSalirMouse,
  }
}
