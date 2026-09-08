import { computed, ref, type Ref } from 'vue'

import type { LayoutGrafico } from '@/shared/charts/layout'

export interface RangoZoom {
  inicioMs: number
  finMs: number
}

/**
 * Composable para selección por arrastre (Brush Selection) y zoom horizontal en gráficos SVG.
 */
export function useBrushZoom(
  layout: Ref<LayoutGrafico> | LayoutGrafico,
  resolverTimestamp: (svgX: number) => number,
) {
  const enArrastre = ref(false)
  const inicioX = ref<number | null>(null)
  const actualX = ref<number | null>(null)
  const rangoZoom = ref<RangoZoom | null>(null)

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
    return Math.max(l.paddingLeft, Math.min(l.ancho - l.paddingRight, svgX))
  }

  const enSeleccionZoom = computed(() => {
    if (!enArrastre.value || inicioX.value === null || actualX.value === null) return false
    return Math.abs(actualX.value - inicioX.value) >= 12
  })

  const rectanguloSeleccion = computed(() => {
    if (!enSeleccionZoom.value || inicioX.value === null || actualX.value === null) return null
    const l = obtenerLayout()
    const xMin = Math.min(inicioX.value, actualX.value)
    const xMax = Math.max(inicioX.value, actualX.value)
    return {
      x: xMin,
      y: l.paddingTop,
      width: Math.max(1, xMax - xMin),
      height: l.plotHeight,
    }
  })

  function iniciarArrastre(clientX: number, target: EventTarget | null): void {
    const svgX = resolverX(clientX, target)
    if (svgX !== null) {
      enArrastre.value = true
      inicioX.value = svgX
      actualX.value = svgX
    }
  }

  function moverArrastre(clientX: number, target: EventTarget | null): void {
    if (!enArrastre.value) return
    const svgX = resolverX(clientX, target)
    if (svgX !== null) {
      actualX.value = svgX
    }
  }

  function finalizarArrastre(): boolean {
    if (!enArrastre.value) return false
    const teniaSeleccion = enSeleccionZoom.value
    if (teniaSeleccion && inicioX.value !== null && actualX.value !== null) {
      const ts1 = resolverTimestamp(inicioX.value)
      const ts2 = resolverTimestamp(actualX.value)
      const inicioMs = Math.min(ts1, ts2)
      const finMs = Math.max(ts1, ts2)
      if (finMs - inicioMs >= 1000) {
        rangoZoom.value = { inicioMs, finMs }
      }
    }
    enArrastre.value = false
    inicioX.value = null
    actualX.value = null
    return teniaSeleccion
  }

  function cancelarArrastre(): void {
    enArrastre.value = false
    inicioX.value = null
    actualX.value = null
  }

  function restablecerZoom(): void {
    rangoZoom.value = null
    cancelarArrastre()
  }

  return {
    enArrastre,
    enSeleccionZoom,
    rectanguloSeleccion,
    rangoZoom,
    iniciarArrastre,
    moverArrastre,
    finalizarArrastre,
    cancelarArrastre,
    restablecerZoom,
  }
}
