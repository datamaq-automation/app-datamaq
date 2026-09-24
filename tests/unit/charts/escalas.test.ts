import { describe, expect, it } from 'vitest'

import {
  calcularBarrasPorSlot,
  marcasEquiespaciadas,
  nivelesLinealesY,
  redondearMaximoLimpio,
  techoConReferencia,
} from '@/shared/charts/escalas'
import { crearLayoutGrafico } from '@/shared/charts/layout'

describe('shared/charts/escalas', () => {
  describe('redondearMaximoLimpio', () => {
    it('redondea a potencias limpias con margen del 15%', () => {
      expect(redondearMaximoLimpio(0, 100)).toBe(100)
      // 80 * 1.15 = 92 => magnitud 10 => ceil(9.2)*10 = 100
      expect(redondearMaximoLimpio(80, 100)).toBe(100)
      // 120 * 1.15 = 138 => magnitud 100 => ceil(1.38)*100 = 200
      expect(redondearMaximoLimpio(120, 100)).toBe(200)
      // 950 * 1.15 = 1092.5 => magnitud 1000 => ceil(1.0925)*1000 = 2000
      expect(redondearMaximoLimpio(950, 100)).toBe(2000)
    })
  })

  describe('techoConReferencia', () => {
    it('con una referencia mayor que lo visible, el techo sale de la referencia (T1)', () => {
      expect(techoConReferencia(500, 8000, 1000)).toBe(redondearMaximoLimpio(8000, 1000))
    })

    it('si la ventana supera la referencia, el techo sale de la ventana (T2)', () => {
      expect(techoConReferencia(9000, 8000, 1000)).toBe(redondearMaximoLimpio(9000, 1000))
    })

    it('sin referencia válida se comporta como redondearMaximoLimpio (T3)', () => {
      for (const referencia of [null, 0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
        expect(techoConReferencia(500, referencia, 1000)).toBe(redondearMaximoLimpio(500, 1000))
      }
    })
  })

  describe('nivelesLinealesY', () => {
    it('genera niveles equiespaciados de 0 a 100%', () => {
      const layout = crearLayoutGrafico({
        ancho: 600,
        alto: 200,
        paddingTop: 20,
        paddingBottom: 20,
      })
      // plotHeight = 160
      const niveles = nivelesLinealesY(100, layout, (v) => `${v} kW`)
      expect(niveles).toHaveLength(5)
      expect(niveles[0]?.valor).toBe(0)
      expect(niveles[0]?.y).toBe(180) // 20 + 160 - 0
      expect(niveles[4]?.valor).toBe(100)
      expect(niveles[4]?.y).toBe(20) // 20 + 160 - 160
      expect(niveles[2]?.valor).toBe(50)
      expect(niveles[2]?.etiqueta).toBe('50 kW')
    })
  })

  describe('calcularBarrasPorSlot', () => {
    it('calcula x, y, width, height centrados en cada slot', () => {
      const layout = crearLayoutGrafico({
        ancho: 600,
        alto: 240,
        paddingLeft: 50,
        paddingRight: 50,
        paddingTop: 20,
        paddingBottom: 20,
      })
      // plotWidth = 500, plotHeight = 200
      const datos = [{ val: 50 }, { val: 100 }]
      const barras = calcularBarrasPorSlot(datos, layout, (d) => (d.val / 100) * 200)
      expect(barras).toHaveLength(2)
      // slotWidth = 250
      expect(barras[0]?.slotWidth).toBe(250)
      expect(barras[0]?.slotX).toBe(50)
      expect(barras[1]?.slotX).toBe(300)
      expect(barras[1]?.height).toBe(200)
      expect(barras[0]?.height).toBe(100)
    })
  })

  describe('marcasEquiespaciadas', () => {
    it('muestra todas las marcas si n <= 12', () => {
      const layout = crearLayoutGrafico()
      const datos = ['Ene', 'Feb', 'Mar']
      const marcas = marcasEquiespaciadas(datos, layout, (d) => d)
      expect(marcas).toHaveLength(3)
      expect(marcas[0]?.etiqueta).toBe('Ene')
    })

    it('submuestrea a 5 marcas si n > 12', () => {
      const layout = crearLayoutGrafico()
      const datos = Array.from({ length: 30 }, (_, i) => `Día ${i + 1}`)
      const marcas = marcasEquiespaciadas(datos, layout, (d) => d)
      expect(marcas).toHaveLength(5)
      expect(marcas[0]?.etiqueta).toBe('Día 1')
      expect(marcas[4]?.etiqueta).toBe('Día 30')
    })
  })
})
