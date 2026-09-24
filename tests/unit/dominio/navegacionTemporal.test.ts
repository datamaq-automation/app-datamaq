import { describe, expect, it } from 'vitest'

import {
  desplazarVentana,
  formatearRangoVentana,
  puedeAvanzar,
  puedeRetroceder,
} from '@/features/telemetria/dominio/navegacionTemporal'

const HORA_MS = 3_600_000
const AHORA = Date.parse('2026-09-24T12:00:00Z')

describe('features/telemetria/dominio/navegacionTemporal', () => {
  describe('desplazarVentana', () => {
    it('desde vivo, "anterior" retrocede un ancho completo respecto de ahora (D2)', () => {
      const hasta = desplazarVentana(null, 8, 'anterior', AHORA)
      expect(hasta?.getTime()).toBe(AHORA - 8 * HORA_MS)
    })

    it('desde histórico, "anterior" retrocede otro ancho', () => {
      const hasta = desplazarVentana(new Date(AHORA - 8 * HORA_MS), 8, 'anterior', AHORA)
      expect(hasta?.getTime()).toBe(AHORA - 16 * HORA_MS)
    })

    it('desde histórico, "siguiente" avanza un ancho si no alcanza el presente', () => {
      const hasta = desplazarVentana(new Date(AHORA - 48 * HORA_MS), 24, 'siguiente', AHORA)
      expect(hasta?.getTime()).toBe(AHORA - 24 * HORA_MS)
    })

    it('"siguiente" que llega o pasa el presente vuelve a vivo (null)', () => {
      expect(desplazarVentana(new Date(AHORA - 8 * HORA_MS), 8, 'siguiente', AHORA)).toBeNull()
      expect(desplazarVentana(new Date(AHORA - 2 * HORA_MS), 8, 'siguiente', AHORA)).toBeNull()
    })

    it('"siguiente" en vivo sigue en vivo', () => {
      expect(desplazarVentana(null, 1, 'siguiente', AHORA)).toBeNull()
    })
  })

  describe('puedeRetroceder', () => {
    it('sin corte informado por el backend siempre permite retroceder', () => {
      expect(puedeRetroceder(null, 168, null, AHORA)).toBe(true)
      expect(puedeRetroceder(new Date(0), 168, null, AHORA)).toBe(true)
    })

    it('en vivo compara ahora - horas contra datosDesde', () => {
      const datosDesde = new Date(AHORA - 10 * HORA_MS)
      expect(puedeRetroceder(null, 8, datosDesde, AHORA)).toBe(true)
      expect(puedeRetroceder(null, 24, datosDesde, AHORA)).toBe(false)
    })

    it('se deshabilita exactamente cuando hasta - horas <= datosDesde (D3)', () => {
      const hasta = new Date(AHORA - 8 * HORA_MS)
      const borde = new Date(hasta.getTime() - 8 * HORA_MS)
      expect(puedeRetroceder(hasta, 8, borde, AHORA)).toBe(false)
      expect(puedeRetroceder(hasta, 8, new Date(borde.getTime() + 1), AHORA)).toBe(false)
      expect(puedeRetroceder(hasta, 8, new Date(borde.getTime() - 1), AHORA)).toBe(true)
    })
  })

  describe('puedeAvanzar', () => {
    it('solo en modo histórico', () => {
      expect(puedeAvanzar(null)).toBe(false)
      expect(puedeAvanzar(new Date(AHORA - HORA_MS))).toBe(true)
    })
  })

  describe('formatearRangoVentana', () => {
    it('describe inicio y fin como día/mes HH:mm – día/mes HH:mm (mismo formato que el eje X)', () => {
      const texto = formatearRangoVentana(new Date(AHORA), 24)
      // `es-AR` no rellena el mes con cero (23/9), igual que las etiquetas del eje X del gráfico.
      expect(texto).toMatch(/^\d{1,2}\/\d{1,2} \d{2}:\d{2} – \d{1,2}\/\d{1,2} \d{2}:\d{2}$/)
    })
  })
})
