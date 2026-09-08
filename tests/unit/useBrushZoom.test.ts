import { describe, expect, it } from 'vitest'

import { useBrushZoom } from '@/shared/charts/useBrushZoom'

describe('useBrushZoom', () => {
  const layoutMock = {
    ancho: 600,
    alto: 260,
    paddingTop: 20,
    paddingBottom: 35,
    paddingLeft: 55,
    paddingRight: 20,
    plotWidth: 525,
    plotHeight: 205,
  }

  function mockSvg() {
    return {
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 600,
        height: 260,
        right: 600,
        bottom: 260,
        x: 0,
        y: 0,
        toJSON: () => {},
      }),
    } as unknown as SVGSVGElement
  }

  it('inicia con estado inactivo y valores nulos', () => {
    const { enArrastre, enSeleccionZoom, rectanguloSeleccion, rangoZoom } = useBrushZoom(
      layoutMock,
      (x) => x * 1000,
    )
    expect(enArrastre.value).toBe(false)
    expect(enSeleccionZoom.value).toBe(false)
    expect(rectanguloSeleccion.value).toBeNull()
    expect(rangoZoom.value).toBeNull()
  })

  it('ignora iniciarArrastre si el target no es un elemento válido', () => {
    const { enArrastre, iniciarArrastre } = useBrushZoom(layoutMock, (x) => x * 1000)
    iniciarArrastre(100, null)
    expect(enArrastre.value).toBe(false)
  })

  it('inicia arrastre y actualiza posición al mover', () => {
    const { enArrastre, enSeleccionZoom, rectanguloSeleccion, iniciarArrastre, moverArrastre } =
      useBrushZoom(layoutMock, (x) => x * 1000)
    const svg = mockSvg()

    iniciarArrastre(100, svg)
    expect(enArrastre.value).toBe(true)
    expect(enSeleccionZoom.value).toBe(false)

    // Movimiento menor a umbral (12px)
    moverArrastre(105, svg)
    expect(enSeleccionZoom.value).toBe(false)
    expect(rectanguloSeleccion.value).toBeNull()

    // Movimiento mayor a umbral
    moverArrastre(150, svg)
    expect(enSeleccionZoom.value).toBe(true)
    expect(rectanguloSeleccion.value).toEqual({
      x: 100,
      y: 20,
      width: 50,
      height: 205,
    })
  })

  it('finaliza arrastre y calcula rangoZoom si hubo selección', () => {
    const { rangoZoom, iniciarArrastre, moverArrastre, finalizarArrastre } = useBrushZoom(
      layoutMock,
      (x) => x * 1000,
    )
    const svg = mockSvg()

    iniciarArrastre(100, svg)
    moverArrastre(200, svg)
    const aplico = finalizarArrastre()

    expect(aplico).toBe(true)
    expect(rangoZoom.value).toEqual({
      inicioMs: 100000,
      finMs: 200000,
    })
  })

  it('restablece el zoom y limpia cualquier estado de arrastre', () => {
    const { rangoZoom, iniciarArrastre, moverArrastre, finalizarArrastre, restablecerZoom } =
      useBrushZoom(layoutMock, (x) => x * 1000)
    const svg = mockSvg()

    iniciarArrastre(100, svg)
    moverArrastre(200, svg)
    finalizarArrastre()
    expect(rangoZoom.value).not.toBeNull()

    restablecerZoom()
    expect(rangoZoom.value).toBeNull()
  })

  it('cancela arrastre sin modificar rangoZoom previo', () => {
    const { enArrastre, iniciarArrastre, cancelarArrastre } = useBrushZoom(
      layoutMock,
      (x) => x * 1000,
    )
    const svg = mockSvg()

    iniciarArrastre(100, svg)
    expect(enArrastre.value).toBe(true)

    cancelarArrastre()
    expect(enArrastre.value).toBe(false)
  })
})
