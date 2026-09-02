import { describe, expect, it } from 'vitest'

import { parsearMensajeInst } from '@/core/services/websocket'
import { analiticaValida, fechaIso, lecturaInstantanea, mensajeWS } from '../fixtures'

describe('core/services/websocket — parsearMensajeInst', () => {
  it('parsa payload DTO (contrato REST) conservando totales y analitica', () => {
    const data = { ...lecturaInstantanea, analitica: analiticaValida }
    const resultado = parsearMensajeInst(data, null, fechaIso)

    expect(resultado.ok).toBe(true)
    if (resultado.ok) {
      expect(resultado.lectura.dispositivo_id).toBe('aa:bb:cc:dd:ee:ff')
      expect(resultado.lectura.fase_r.voltage_V).toBe(223.4)
      expect(resultado.lectura.potencia_activa_total_W).toBe(755.0)
      expect(resultado.lectura.analitica?.estado_fp).toBe('PENALIZADO')
    }
  })

  it('degrada enums desconocidos a SIN_DATOS sin lanzar', () => {
    const data = {
      ...lecturaInstantanea,
      analitica: { ...analiticaValida, estado_fp: 'DESCONOCIDO' },
    }
    const resultado = parsearMensajeInst(data, null, fechaIso)

    expect(resultado.ok).toBe(true)
    if (resultado.ok) {
      expect(resultado.lectura.analitica?.estado_fp).toBe('SIN_DATOS')
    }
  })

  it('parsa payload raíz root-n por fallback y suma totales', () => {
    const data = { n: 'R', v: 223.4, i: 1.2, p: 250, q: 30 }
    const resultado = parsearMensajeInst(data, 'mac', fechaIso)

    expect(resultado.ok).toBe(true)
    if (resultado.ok) {
      expect(resultado.lectura.fase_r.voltage_V).toBe(223.4)
      expect(resultado.lectura.fase_r.net_active_power_W).toBe(250)
      expect(resultado.lectura.potencia_activa_total_W).toBe(250)
      expect(resultado.lectura.fase_s.net_active_power_W).toBeNull()
      expect(resultado.lectura.fase_t.net_active_power_W).toBeNull()
    }
  })

  it('parsa payload legacy arreglo f por fallback (regresión)', () => {
    const resultado = parsearMensajeInst(mensajeWS.data, 'mac', fechaIso)

    expect(resultado.ok).toBe(true)
    if (resultado.ok) {
      expect(resultado.lectura.fase_r.voltage_V).toBe(223.4)
      expect(resultado.lectura.potencia_activa_total_W).toBe(755.0)
    }
  })

  it('descarta payload incomprensible sin lanzar', () => {
    expect(parsearMensajeInst({ foo: 'bar' }, null, fechaIso).ok).toBe(false)
    expect(parsearMensajeInst({}, 'mac', fechaIso).ok).toBe(false)
  })
})
