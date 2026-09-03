import { describe, expect, it, vi } from 'vitest'

import { crearLayoutGrafico } from '@/shared/charts/layout'
import { useHoverGrafico } from '@/shared/charts/useHoverGrafico'

describe('shared/charts/useHoverGrafico', () => {
  const layout = crearLayoutGrafico({ ancho: 600, paddingLeft: 50, paddingRight: 50 })
  // plotWidth = 500, rango válido de svgX = [50, 550]

  it('inicia con indiceHover nulo', () => {
    const { indiceHover } = useHoverGrafico(layout, () => 1)
    expect(indiceHover.value).toBeNull()
  })

  it('llama a resolverIndice cuando el cursor está dentro del área válida', () => {
    const resolver = vi.fn().mockReturnValue(3)
    const { indiceHover, alMoverMouse } = useHoverGrafico(layout, resolver)

    const fakeSvg = {
      getBoundingClientRect: () => ({ left: 0, width: 600 }),
    }

    const mouseEvent = {
      clientX: 300,
      currentTarget: fakeSvg,
    } as unknown as MouseEvent

    alMoverMouse(mouseEvent)
    expect(resolver).toHaveBeenCalledWith(300)
    expect(indiceHover.value).toBe(3)
  })

  it('asigna null si el cursor se sale de los márgenes laterales', () => {
    const resolver = vi.fn().mockReturnValue(1)
    const { indiceHover, alMoverMouse } = useHoverGrafico(layout, resolver)

    const fakeSvg = {
      getBoundingClientRect: () => ({ left: 0, width: 600 }),
    }

    // Fuera por izquierda (< 50)
    alMoverMouse({ clientX: 30, currentTarget: fakeSvg } as unknown as MouseEvent)
    expect(indiceHover.value).toBeNull()

    // Fuera por derecha (> 550)
    alMoverMouse({ clientX: 580, currentTarget: fakeSvg } as unknown as MouseEvent)
    expect(indiceHover.value).toBeNull()
  })

  it('limpia indiceHover al disparar alSalirMouse', () => {
    const { indiceHover, alSalirMouse } = useHoverGrafico(layout, () => 2)
    indiceHover.value = 2
    alSalirMouse()
    expect(indiceHover.value).toBeNull()
  })
})
