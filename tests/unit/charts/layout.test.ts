import { describe, expect, it } from 'vitest'

import { crearLayoutGrafico } from '@/shared/charts/layout'

describe('shared/charts/layout', () => {
  it('usa valores por defecto estándar', () => {
    const layout = crearLayoutGrafico()
    expect(layout.ancho).toBe(600)
    expect(layout.alto).toBe(240)
    expect(layout.paddingLeft).toBe(50)
    expect(layout.plotWidth).toBe(530) // 600 - 50 - 20
    expect(layout.plotHeight).toBe(185) // 240 - 20 - 35
  })

  it('permite sobreescribir dimensiones y paddings', () => {
    const layout = crearLayoutGrafico({
      ancho: 800,
      alto: 300,
      paddingLeft: 65,
      paddingRight: 15,
      paddingTop: 10,
      paddingBottom: 40,
    })
    expect(layout.ancho).toBe(800)
    expect(layout.alto).toBe(300)
    expect(layout.plotWidth).toBe(720) // 800 - 65 - 15
    expect(layout.plotHeight).toBe(250) // 300 - 10 - 40
  })
})
