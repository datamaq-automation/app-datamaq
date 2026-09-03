import { describe, expect, it } from 'vitest'

import { posicionarTooltip } from '@/shared/charts/estiloTooltip'

describe('shared/charts/estiloTooltip', () => {
  it('posiciona a la derecha del cursor si x <= 65% del ancho', () => {
    // 600 * 0.65 = 390
    const estilo = posicionarTooltip(300, 600)
    expect(estilo.left).toBe('300px')
    expect(estilo.top).toBe('16px')
    expect(estilo.transform).toBe('translateX(10px)')
  })

  it('invierte (flip) a la izquierda si x > 65% del ancho para no desbordar', () => {
    const estilo = posicionarTooltip(450, 600)
    expect(estilo.left).toBe('450px')
    expect(estilo.transform).toBe('translateX(-105%)')
  })
})
