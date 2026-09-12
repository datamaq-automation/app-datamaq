import { describe, expect, it } from 'vitest'
import { useSvgPanZoom } from '@/features/unifilar/composables/useSvgPanZoom'

describe('features/unifilar/composables/useSvgPanZoom', () => {
  it('inicializa con el viewBox por defecto', () => {
    const { viewBox, viewBoxStr, zoomLevel } = useSvgPanZoom({ baseWidth: 1200, baseHeight: 800 })
    expect(viewBox.minX).toBe(0)
    expect(viewBox.minY).toBe(0)
    expect(viewBox.width).toBe(1200)
    expect(viewBox.height).toBe(800)
    expect(viewBoxStr.value).toBe('0 0 1200 800')
    expect(zoomLevel.value).toBe(1)
  })

  it('permite hacer zoomIn, zoomOut y resetView', () => {
    const { viewBox, zoomIn, zoomOut, resetView, zoomLevel } = useSvgPanZoom({
      baseWidth: 1000,
      baseHeight: 600,
    })

    zoomIn()
    expect(zoomLevel.value).toBeGreaterThan(1)
    expect(viewBox.width).toBeLessThan(1000)

    zoomOut()
    zoomOut()
    expect(zoomLevel.value).toBeLessThan(1)
    expect(viewBox.width).toBeGreaterThan(1000)

    resetView()
    expect(viewBox.width).toBe(1000)
    expect(viewBox.height).toBe(600)
    expect(viewBox.minX).toBe(0)
    expect(viewBox.minY).toBe(0)
  })

  it('respeta límites mínimo y máximo de zoom', () => {
    const { zoomIn, zoomOut, zoomLevel } = useSvgPanZoom({
      baseWidth: 1000,
      baseHeight: 600,
      minZoom: 0.5,
      maxZoom: 2.0,
    })

    for (let i = 0; i < 10; i++) zoomOut()
    expect(zoomLevel.value).toBeCloseTo(0.5, 2)

    for (let i = 0; i < 15; i++) zoomIn()
    expect(zoomLevel.value).toBeCloseTo(2.0, 2)
  })

  it('maneja eventos de mouse drag y wheel', () => {
    const panZoom = useSvgPanZoom({ baseWidth: 1000, baseHeight: 600 })

    // MouseDown con botón secundario no inicia drag
    panZoom.onMouseDown({ button: 2, clientX: 100, clientY: 100 } as MouseEvent)
    expect(panZoom.isDragging.value).toBe(false)

    // MouseDown con botón principal
    panZoom.onMouseDown({ button: 0, clientX: 100, clientY: 100 } as MouseEvent)
    expect(panZoom.isDragging.value).toBe(true)

    // MouseMove durante drag
    panZoom.onMouseMove({ clientX: 120, clientY: 130 } as MouseEvent)
    expect(panZoom.viewBox.minX).toBe(-20)
    expect(panZoom.viewBox.minY).toBe(-30)

    // MouseUp finaliza drag
    panZoom.onMouseUp()
    expect(panZoom.isDragging.value).toBe(false)

    // MouseMove sin drag no modifica viewBox
    panZoom.onMouseMove({ clientX: 200, clientY: 200 } as MouseEvent)
    expect(panZoom.viewBox.minX).toBe(-20)

    // Wheel zoom in y zoom out
    const preventDefault = () => {}
    panZoom.onWheel({ deltaY: -100, preventDefault } as unknown as WheelEvent)
    expect(panZoom.zoomLevel.value).toBeGreaterThan(1)

    panZoom.onWheel({ deltaY: 100, preventDefault } as unknown as WheelEvent)
  })

  it('acepta un initialZoom que arranca más cerca, centrado, sin afectar resetView', () => {
    const { viewBox, zoomLevel, resetView } = useSvgPanZoom({
      baseWidth: 1000,
      baseHeight: 600,
      initialZoom: 2,
    })

    expect(zoomLevel.value).toBeCloseTo(2, 5)
    expect(viewBox.width).toBe(500)
    expect(viewBox.height).toBe(300)
    // Centrado respecto al contenido completo (1000x600)
    expect(viewBox.minX).toBe(250)
    expect(viewBox.minY).toBe(150)

    resetView()
    expect(viewBox.width).toBe(1000)
    expect(viewBox.height).toBe(600)
    expect(zoomLevel.value).toBe(1)
  })

  it('sin initialZoom, arranca en zoom 1 (comportamiento por defecto sin cambios)', () => {
    const { zoomLevel, viewBox } = useSvgPanZoom({ baseWidth: 900, baseHeight: 500 })
    expect(zoomLevel.value).toBe(1)
    expect(viewBox.minX).toBe(0)
    expect(viewBox.minY).toBe(0)
  })

  it('zoomAtPoint con coordenadas relativas a elemento SVG', () => {
    const panZoom = useSvgPanZoom({ baseWidth: 1000, baseHeight: 600 })
    const mockSvgEl = {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 500, height: 300 }),
    } as unknown as SVGSVGElement

    panZoom.zoomAtPoint(1.2, 250, 150, mockSvgEl)
    expect(panZoom.zoomLevel.value).toBeGreaterThan(1)
  })
})
