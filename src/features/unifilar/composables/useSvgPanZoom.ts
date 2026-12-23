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
  /**
   * Centro vertical del contenido (coordenadas del viewBox).
   * Si se proporciona, el viewport se centrarará en este punto verticalmente.
   * Ej: contenido entre y=50 y y=355 → centro en y=202.5
   */
  contentCenterY?: number
}

export interface CajaContenido {
  x: number
  y: number
  width: number
  height: number
}

const MARGEN_CONTENIDO = 24
const ESCALA_MAXIMA = 1.6
/** Píxeles por unidad: por debajo, los rótulos de 11 px bajan de 6 px. */
const ESCALA_LEGIBLE = 0.6

export function useSvgPanZoom(options: SvgPanZoomOptions = {}) {
  const baseWidth = options.baseWidth ?? 1200
  const baseHeight = options.baseHeight ?? 800
  const minZoom = options.minZoom ?? 0.4
  const maxZoom = options.maxZoom ?? 3.5
  const initialZoom = Math.min(Math.max(options.initialZoom ?? 1, minZoom), maxZoom)
  const initialWidth = baseWidth / initialZoom
  const initialHeight = baseHeight / initialZoom
  const contentCenterY = options.contentCenterY ?? baseHeight / 2

  const svgContainer = ref<SVGSVGElement | null>(null)
  const containerSize = reactive({ width: 0, height: 0 })

  // Calcular posición inicial considerando aspect ratio del contenedor
  function calculateInitialPosition() {
    const rect = svgContainer.value?.getBoundingClientRect()
    if (!rect) {
      return {
        minX: (baseWidth - initialWidth) / 2,
        minY: contentCenterY - initialHeight / 2,
      }
    }

    const containerWidth = rect.width
    const containerHeight = rect.height
    containerSize.width = containerWidth
    containerSize.height = containerHeight

    // El viewBox se escala dentro del contenedor usando preserveAspectRatio="xMidYMid meet"
    // Calcular cuál es la escala aplicada por el SVG
    const containerAspect = containerWidth / containerHeight
    const viewBoxAspect = baseWidth / baseHeight

    let minX: number
    let minY: number

    if (containerAspect > viewBoxAspect) {
      // Contenedor más ancho que el viewBox: SVG se limita por altura
      // El ancho visible en el viewBox es: containerWidth * (baseHeight / containerHeight)
      const visibleWidth = containerWidth * (baseHeight / containerHeight)
      minX = (baseWidth - visibleWidth) / 2
      minY = contentCenterY - initialHeight / 2
    } else {
      // Contenedor más angosto que el viewBox: SVG se limita por ancho
      // La altura visible en el viewBox es: containerHeight * (baseWidth / containerWidth)
      const visibleHeight = containerHeight * (baseWidth / containerWidth)
      minX = (baseWidth - initialWidth) / 2
      minY = contentCenterY - visibleHeight / 2
    }

    return { minX, minY }
  }

  const initialPos = calculateInitialPosition()

  const viewBox = reactive({
    minX: initialPos.minX,
    minY: initialPos.minY,
    width: initialWidth,
    height: initialHeight,
  })

  const isDragging = ref(false)
  const dragStart = reactive({ x: 0, y: 0 })
  const zoomLevel = computed(() => vistaCompleta.width / viewBox.width)

  // Vista completa a la que vuelve `resetView()`; `ajustarAContenido` la reemplaza por el encuadre
  // del diagrama real.
  const vistaCompleta = reactive({ minX: 0, minY: 0, width: baseWidth, height: baseHeight })

  const viewBoxStr = computed(
    () => `${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`,
  )

  function resetView() {
    Object.assign(viewBox, vistaCompleta)
  }

  /**
   * Encuadra el contenido real, centrado y con margen. Un diagrama chico no se agranda más de
   * `ESCALA_MAXIMA`; uno que quedaría ilegible arranca acercado, y «Centrar» lo muestra entero.
   */
  function ajustarAContenido(caja: CajaContenido): void {
    const rect = svgContainer.value?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0 || caja.width <= 0) return

    const encuadrar = (escala: number, centroX: number, centroY: number) => {
      const width = rect.width / escala
      const height = rect.height / escala
      return { minX: centroX - width / 2, minY: centroY - height / 2, width, height }
    }
    const centroX = caja.x + caja.width / 2
    const centroY = caja.y + caja.height / 2
    const escala = Math.min(
      rect.width / (caja.width + MARGEN_CONTENIDO * 2),
      rect.height / (caja.height + MARGEN_CONTENIDO * 2),
      ESCALA_MAXIMA,
    )
    Object.assign(vistaCompleta, encuadrar(escala, centroX, centroY))
    Object.assign(viewBox, encuadrar(Math.max(escala, ESCALA_LEGIBLE), centroX, centroY))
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

    const newWidth = vistaCompleta.width / targetZoom
    const newHeight = vistaCompleta.height / targetZoom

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
    desplazar(e.clientX, e.clientY, svgEl)
  }

  function desplazar(clientX: number, clientY: number, svgEl?: SVGSVGElement | null) {
    if (!isDragging.value) return
    const rect = svgEl?.getBoundingClientRect()
    const scaleX = rect ? viewBox.width / rect.width : 1
    const scaleY = rect ? viewBox.height / rect.height : 1

    const dx = (clientX - dragStart.x) * scaleX
    const dy = (clientY - dragStart.y) * scaleY

    viewBox.minX -= dx
    viewBox.minY -= dy

    dragStart.x = clientX
    dragStart.y = clientY
  }

  function onTouchStart(e: TouchEvent) {
    const toque = e.touches[0]
    if (e.touches.length !== 1 || !toque) return
    isDragging.value = true
    dragStart.x = toque.clientX
    dragStart.y = toque.clientY
  }

  function onTouchMove(e: TouchEvent, svgEl?: SVGSVGElement | null) {
    const toque = e.touches[0]
    if (toque) desplazar(toque.clientX, toque.clientY, svgEl)
  }

  function onMouseUp() {
    isDragging.value = false
  }

  function onWheel(e: WheelEvent, svgEl?: SVGSVGElement | null) {
    e.preventDefault()
    const factor = e.deltaY < 0 ? 1.15 : 0.85
    zoomAtPoint(factor, e.clientX, e.clientY, svgEl)
  }

  function setSvgElement(el: SVGSVGElement | null) {
    svgContainer.value = el
    if (el) {
      const pos = calculateInitialPosition()
      viewBox.minX = pos.minX
      viewBox.minY = pos.minY
    }
  }

  return {
    viewBox,
    viewBoxStr,
    zoomLevel,
    isDragging,
    svgContainer,
    setSvgElement,
    resetView,
    zoomIn,
    zoomOut,
    zoomAtPoint,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    onTouchStart,
    onTouchMove,
    ajustarAContenido,
    onWheel,
  }
}
