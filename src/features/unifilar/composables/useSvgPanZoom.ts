import { computed, reactive, ref } from 'vue'

export interface SvgPanZoomOptions {
  baseWidth?: number
  baseHeight?: number
  minZoom?: number
  maxZoom?: number
  /**
   * Escala inicial (>1 acerca, centrado en el contenido) para arrancar más legible en pantallas
   * angostas, sin cambiar a qué vuelve `resetView()` (siempre zoom 1, el diagrama completo).
   */
  initialZoom?: number
}

export function useSvgPanZoom(options: SvgPanZoomOptions = {}) {
  const baseWidth = options.baseWidth ?? 1200
  const baseHeight = options.baseHeight ?? 800
  const minZoom = options.minZoom ?? 0.4
  const maxZoom = options.maxZoom ?? 3.5
  const initialZoom = Math.min(Math.max(options.initialZoom ?? 1, minZoom), maxZoom)
  const initialWidth = baseWidth / initialZoom
  const initialHeight = baseHeight / initialZoom

  const viewBox = reactive({
    minX: (baseWidth - initialWidth) / 2,
    minY: (baseHeight - initialHeight) / 2,
    width: initialWidth,
    height: initialHeight,
  })

  const isDragging = ref(false)
  const dragStart = reactive({ x: 0, y: 0 })
  const zoomLevel = computed(() => baseWidth / viewBox.width)

  const viewBoxStr = computed(
    () => `${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`,
  )

  function resetView() {
    viewBox.minX = 0
    viewBox.minY = 0
    viewBox.width = baseWidth
    viewBox.height = baseHeight
  }

  function zoomAtPoint(
    factor: number,
    clientX?: number,
    clientY?: number,
    svgEl?: SVGSVGElement | null,
  ) {
    const currentZoom = zoomLevel.value
    const targetZoom = Math.min(Math.max(currentZoom * factor, minZoom), maxZoom)
    const effectiveFactor = targetZoom / currentZoom

    if (Math.abs(effectiveFactor - 1) < 0.001) return

    const newWidth = baseWidth / targetZoom
    const newHeight = baseHeight / targetZoom

    if (clientX !== undefined && clientY !== undefined && svgEl) {
      const rect = svgEl.getBoundingClientRect()
      const relX = (clientX - rect.left) / rect.width
      const relY = (clientY - rect.top) / rect.height

      const pX = viewBox.minX + relX * viewBox.width
      const pY = viewBox.minY + relY * viewBox.height

      viewBox.minX = pX - relX * newWidth
      viewBox.minY = pY - relY * newHeight
    } else {
      const cx = viewBox.minX + viewBox.width / 2
      const cy = viewBox.minY + viewBox.height / 2
      viewBox.minX = cx - newWidth / 2
      viewBox.minY = cy - newHeight / 2
    }

    viewBox.width = newWidth
    viewBox.height = newHeight
  }

  function zoomIn() {
    zoomAtPoint(1.25)
  }

  function zoomOut() {
    zoomAtPoint(0.8)
  }

  function onMouseDown(e: MouseEvent) {
    if (e.button !== 0) return // Solo botón principal
    isDragging.value = true
    dragStart.x = e.clientX
    dragStart.y = e.clientY
  }

  function onMouseMove(e: MouseEvent, svgEl?: SVGSVGElement | null) {
    if (!isDragging.value) return
    const rect = svgEl?.getBoundingClientRect()
    const scaleX = rect ? viewBox.width / rect.width : 1
    const scaleY = rect ? viewBox.height / rect.height : 1

    const dx = (e.clientX - dragStart.x) * scaleX
    const dy = (e.clientY - dragStart.y) * scaleY

    viewBox.minX -= dx
    viewBox.minY -= dy

    dragStart.x = e.clientX
    dragStart.y = e.clientY
  }

  function onMouseUp() {
    isDragging.value = false
  }

  function onWheel(e: WheelEvent, svgEl?: SVGSVGElement | null) {
    e.preventDefault()
    const factor = e.deltaY < 0 ? 1.15 : 0.85
    zoomAtPoint(factor, e.clientX, e.clientY, svgEl)
  }

  return {
    viewBox,
    viewBoxStr,
    zoomLevel,
    isDragging,
    resetView,
    zoomIn,
    zoomOut,
    zoomAtPoint,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    onWheel,
  }
}
