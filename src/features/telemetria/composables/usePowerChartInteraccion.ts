import { computed, type Ref } from 'vue'

import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import type { crearLayoutGrafico } from '@/shared/charts/layout'
import { useBrushZoom } from '@/shared/charts/useBrushZoom'
import { useHoverGrafico } from '@/shared/charts/useHoverGrafico'

export interface OpcionesPowerChartInteraccion {
  lecturas: () => LecturaConOrigen[]
  hasta: () => Date | null
  rangoActivo: Ref<number>
  layout: ReturnType<typeof crearLayoutGrafico>
}

export function usePowerChartInteraccion(opciones: OpcionesPowerChartInteraccion) {
  const { layout, rangoActivo } = opciones

  const lecturasOrdenadas = computed(() =>
    [...opciones.lecturas()].sort((a, b) => a.registrado_en.localeCompare(b.registrado_en)),
  )

  const {
    rectanguloSeleccion,
    rangoZoom,
    enSeleccionZoom,
    iniciarArrastre,
    moverArrastre,
    finalizarArrastre,
    cancelarArrastre,
    restablecerZoom,
  } = useBrushZoom(layout, (svgX) => resolverTimestamp(svgX))

  const dominioTemporal = computed(() => {
    const lista = lecturasOrdenadas.value
    if (lista.length === 0) return { tMin: 0, tMax: 0 }
    if (rangoZoom.value) {
      return {
        tMin: rangoZoom.value.inicioMs,
        tMax: rangoZoom.value.finMs,
      }
    }
    const tMax =
      opciones.hasta()?.getTime() ?? new Date(lista[lista.length - 1]!.registrado_en).getTime()
    const ventanaMs = rangoActivo.value * 3_600_000

    return {
      tMin: tMax - ventanaMs,
      tMax,
    }
  })

  function resolverTimestamp(svgX: number): number {
    const { tMin, tMax } = dominioTemporal.value
    if (tMax <= tMin) return tMin
    const proporcion = (svgX - layout.paddingLeft) / layout.plotWidth
    return tMin + proporcion * (tMax - tMin)
  }

  function escalarX(timestampMs: number): number {
    const { tMin, tMax } = dominioTemporal.value
    if (tMax <= tMin) return layout.paddingLeft + layout.plotWidth / 2
    return layout.paddingLeft + ((timestampMs - tMin) / (tMax - tMin)) * layout.plotWidth
  }

  const lecturasVisibles = computed(() => {
    const lista = lecturasOrdenadas.value
    if (lista.length === 0) return []
    const { tMin, tMax } = dominioTemporal.value
    if (rangoZoom.value) {
      const dentro = lista.filter((l) => {
        const ts = new Date(l.registrado_en).getTime()
        return ts >= tMin && ts <= tMax
      })
      return dentro.length > 0
        ? dentro
        : lista.filter((l) => new Date(l.registrado_en).getTime() >= tMin)
    }
    return lista.filter((l) => {
      const ts = new Date(l.registrado_en).getTime()
      return ts >= tMin && ts <= tMax
    })
  })

  const {
    indiceHover,
    alMoverMouse: alMoverMouseHover,
    alMoverTouch: alMoverTouchHover,
    alSalirMouse: alSalirMouseHover,
  } = useHoverGrafico(layout, (mouseX: number) => {
    const n = lecturasVisibles.value.length
    if (n === 0) return null
    if (n === 1) return 0

    const { tMin, tMax } = dominioTemporal.value
    if (tMax <= tMin) return 0

    const ratio = (mouseX - layout.paddingLeft) / layout.plotWidth
    const objetivoMs = tMin + ratio * (tMax - tMin)

    let mejorIdx = 0
    let mejorDiff = Infinity
    for (let i = 0; i < n; i++) {
      const ts = new Date(lecturasVisibles.value[i]!.registrado_en).getTime()
      const diff = Math.abs(ts - objetivoMs)
      if (diff < mejorDiff) {
        mejorDiff = diff
        mejorIdx = i
      }
    }
    return mejorIdx
  })

  function alPresionarMouse(evento: MouseEvent): void {
    iniciarArrastre(evento.clientX, evento.currentTarget || evento.target)
  }

  function alMoverMouse(evento: MouseEvent): void {
    moverArrastre(evento.clientX, evento.currentTarget || evento.target)
    if (!enSeleccionZoom.value) {
      alMoverMouseHover(evento)
    }
  }

  function alSoltarMouse(): void {
    finalizarArrastre()
  }

  function alIniciarTouch(evento: TouchEvent): void {
    const touch = evento.touches[0]
    if (touch) {
      iniciarArrastre(touch.clientX, evento.currentTarget || evento.target)
    }
    alMoverTouchHover(evento)
  }

  function alMoverTouch(evento: TouchEvent): void {
    const touch = evento.touches[0]
    if (touch) {
      moverArrastre(touch.clientX, evento.currentTarget || evento.target)
    }
    alMoverTouchHover(evento)
  }

  function alFinalizarTouch(): void {
    finalizarArrastre()
    alSalirMouseHover()
  }

  function alSalirMouse(): void {
    cancelarArrastre()
    alSalirMouseHover()
  }

  const lecturaActiva = computed(() => {
    if (indiceHover.value === null || !lecturasVisibles.value[indiceHover.value]) return null
    return lecturasVisibles.value[indiceHover.value]
  })

  const posicionHoverX = computed(() => {
    if (indiceHover.value === null) return 0
    const lectura = lecturasVisibles.value[indiceHover.value]
    if (!lectura) return 0
    return escalarX(new Date(lectura.registrado_en).getTime())
  })

  return {
    lecturasOrdenadas,
    rectanguloSeleccion,
    rangoZoom,
    restablecerZoom,
    dominioTemporal,
    escalarX,
    lecturasVisibles,
    alPresionarMouse,
    alMoverMouse,
    alSoltarMouse,
    alIniciarTouch,
    alMoverTouch,
    alFinalizarTouch,
    alSalirMouse,
    lecturaActiva,
    posicionHoverX,
  }
}
