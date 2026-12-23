import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  actualizarDispositivo,
  calibrarDispositivo,
  listarAlertas,
  listarDispositivos,
  listarEnergiasAgregadas,
  listarEnergiasAgregadasConCorte,
  listarInstantaneas,
  listarPlantas,
  listarResumenHistoricoNodo,
  listarVentanaInstantaneas,
  obtenerResumenNodo,
  obtenerUltimaTelemetria,
  resolverAlerta,
} from '@/core/services/telemetry'
import { LIMIT_ALERTAS_MAX, LIMIT_TELEMETRIA_MAX } from '@/shared/config/constants'
import {
  alertaValida,
  dispositivoValido,
  energiaAgregadaPrimerPeriodo,
  energiaAgregadaValida,
  energiaAgregadaValida2,
  lecturaInstantanea,
  plantaValida,
  telemetriaLatest,
} from '../fixtures'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}))

import { httpClient } from '@/core/http/client'

const getMock = vi.mocked(httpClient.get)
const postMock = vi.mocked(httpClient.post)
const patchMock = vi.mocked(httpClient.patch)

describe('core/services/telemetry', () => {
  beforeEach(() => {
    getMock.mockReset()
    postMock.mockReset()
    patchMock.mockReset()
  })

  it('listarPlantas sin organizacion_id consulta sin params', async () => {
    getMock.mockResolvedValue({ data: [plantaValida] })
    await expect(listarPlantas()).resolves.toEqual([plantaValida])
    expect(getMock).toHaveBeenCalledWith('/api/v1/plantas', { params: undefined })
  })

  it('listarPlantas envía organizacion_id y parsea', async () => {
    getMock.mockResolvedValue({ data: [plantaValida] })
    await expect(listarPlantas('org-1')).resolves.toEqual([plantaValida])
    expect(getMock).toHaveBeenCalledWith('/api/v1/plantas', {
      params: { organizacion_id: 'org-1' },
    })
  })

  it('listarDispositivos envía planta_id y parsea', async () => {
    getMock.mockResolvedValue({ data: [dispositivoValido] })
    await expect(listarDispositivos('planta-1')).resolves.toEqual([dispositivoValido])
    expect(getMock).toHaveBeenCalledWith('/api/v1/dispositivos', {
      params: { planta_id: 'planta-1' },
    })
  })

  it('obtenerUltimaTelemetria parsea latest', async () => {
    getMock.mockResolvedValue({ data: telemetriaLatest })
    await expect(obtenerUltimaTelemetria('dev-1')).resolves.toEqual(telemetriaLatest)
  })

  it('listarInstantaneas aplica límite por defecto', async () => {
    getMock.mockResolvedValue({ data: [lecturaInstantanea] })
    await expect(listarInstantaneas('dev-1')).resolves.toEqual([lecturaInstantanea])
    expect(getMock).toHaveBeenCalledWith('/api/v1/telemetria/instantaneous/dev-1', {
      params: { limit: 100 },
    })
  })

  it('listarInstantaneas respeta máximo y hours', async () => {
    getMock.mockResolvedValue({ data: [] })
    await listarInstantaneas('dev-1', 99_999, 24)
    expect(getMock).toHaveBeenCalledWith('/api/v1/telemetria/instantaneous/dev-1', {
      params: { limit: LIMIT_TELEMETRIA_MAX, hours: 24 },
    })
  })

  it('listarInstantaneas eleva hours < 1 al mínimo entero 1 para cumplir con el contrato FastAPI ge=1', async () => {
    getMock.mockResolvedValue({ data: [] })
    await listarInstantaneas('dev-1', undefined, 0.25)
    expect(getMock).toHaveBeenCalledWith('/api/v1/telemetria/instantaneous/dev-1', {
      params: { limit: 100, hours: 1 },
    })
  })

  it('listarInstantaneas normaliza a orden cronológico ascendente', async () => {
    const vieja = { ...lecturaInstantanea, id: 1, registrado_en: '2026-08-17T08:00:00Z' }
    const media = { ...lecturaInstantanea, id: 2, registrado_en: '2026-08-17T10:00:00Z' }
    const nueva = { ...lecturaInstantanea, id: 3, registrado_en: '2026-08-17T12:00:00Z' }
    // El backend responde descendente (más reciente primero)
    getMock.mockResolvedValue({ data: [nueva, media, vieja] })

    const resultado = await listarInstantaneas('dev-1')
    expect(resultado.map((l) => l.registrado_en)).toEqual([
      '2026-08-17T08:00:00Z',
      '2026-08-17T10:00:00Z',
      '2026-08-17T12:00:00Z',
    ])
  })

  it('listarVentanaInstantaneas envía hasta en ISO UTC sin milisegundos y lee X-Datos-Desde', async () => {
    getMock.mockResolvedValue({
      data: [lecturaInstantanea],
      headers: { 'x-datos-desde': '2026-08-29T10:00:00Z' },
    })
    const resultado = await listarVentanaInstantaneas(
      'dev-1',
      500,
      8,
      new Date('2026-09-10T08:00:00.123Z'),
    )
    expect(getMock).toHaveBeenCalledWith('/api/v1/telemetria/instantaneous/dev-1', {
      params: { limit: 500, hours: 8, hasta: '2026-09-10T08:00:00Z' },
    })
    expect(resultado.items).toEqual([lecturaInstantanea])
    expect(resultado.datosDesde?.toISOString()).toBe('2026-08-29T10:00:00.000Z')
  })

  it('listarVentanaInstantaneas sin hasta no envía el param y sin header devuelve datosDesde null', async () => {
    getMock.mockResolvedValue({ data: [] })
    const resultado = await listarVentanaInstantaneas('dev-1', 500, 24, null)
    expect(getMock).toHaveBeenCalledWith('/api/v1/telemetria/instantaneous/dev-1', {
      params: { limit: 500, hours: 24 },
    })
    expect(resultado.datosDesde).toBeNull()
  })

  it('listarVentanaInstantaneas trata un X-Datos-Desde inválido como sin corte', async () => {
    getMock.mockResolvedValue({ data: [], headers: { 'x-datos-desde': 'no-es-fecha' } })
    const resultado = await listarVentanaInstantaneas('dev-1', 500, 24)
    expect(resultado.datosDesde).toBeNull()
  })

  it('listarResumenHistoricoNodo envía hasta, ordena y lee X-Datos-Desde', async () => {
    const punto = {
      momento: '2026-09-10T07:00:00Z',
      potencia_activa_total_w: 10,
      potencia_reactiva_total_var: 1,
      potencia_aparente_total_va: 10.05,
      factor_desplazamiento_total: 0.99,
      dispositivos_sin_dato: [],
    }
    const anterior = { ...punto, momento: '2026-09-10T06:00:00Z' }
    getMock.mockResolvedValue({
      data: [punto, anterior],
      headers: { 'x-datos-desde': '2026-09-01T00:00:00Z' },
    })
    const resultado = await listarResumenHistoricoNodo(
      'planta-1',
      'nodo-1',
      8,
      new Date('2026-09-10T08:00:00Z'),
    )
    expect(getMock).toHaveBeenCalledWith(
      '/api/v1/plantas/planta-1/unifilar/nodos/nodo-1/resumen/historico',
      { params: { hours: 8, hasta: '2026-09-10T08:00:00Z' }, timeout: 30000, signal: undefined },
    )
    expect(resultado.items.map((p) => p.momento)).toEqual([
      '2026-09-10T06:00:00Z',
      '2026-09-10T07:00:00Z',
    ])
    expect(resultado.datosDesde?.toISOString()).toBe('2026-09-01T00:00:00.000Z')
  })

  it('obtenerResumenNodo envía timeout de 30s, periodo_dias y signal opcional', async () => {
    const nodoResumenValido = {
      planta_id: 'planta-1',
      nodo_id: 'node-total-planta',
      es_virtual: true,
      dispositivos_ids: ['dev-101'],
      potencia_activa_total_w: 1000,
      potencia_reactiva_total_var: 100,
      potencia_aparente_total_va: 1005,
      factor_desplazamiento_total: 0.99,
      dispositivos_sin_dato: [],
    }
    getMock.mockResolvedValue({ data: nodoResumenValido })

    const controller = new AbortController()
    const res = await obtenerResumenNodo('planta-1', 'node-total-planta', 15, controller.signal)

    expect(getMock).toHaveBeenCalledWith(
      '/api/v1/plantas/planta-1/unifilar/nodos/node-total-planta/resumen',
      {
        params: { periodo_dias: 15 },
        timeout: 30000,
        signal: controller.signal,
      },
    )
    expect(res.planta_id).toBe('planta-1')
  })

  it('listarResumenHistoricoNodo envía timeout de 30s y propaga signal', async () => {
    getMock.mockResolvedValue({ data: [], headers: {} })
    const controller = new AbortController()

    await listarResumenHistoricoNodo('planta-1', 'nodo-1', 12, null, controller.signal)

    expect(getMock).toHaveBeenCalledWith(
      '/api/v1/plantas/planta-1/unifilar/nodos/nodo-1/resumen/historico',
      {
        params: { hours: 12 },
        timeout: 30000,
        signal: controller.signal,
      },
    )
  })

  it('lee X-Potencia-Referencia-W en la ventana del dispositivo y del nodo (T4)', async () => {
    getMock.mockResolvedValue({ data: [], headers: { 'x-potencia-referencia-w': '8123.5' } })
    const dispositivo = await listarVentanaInstantaneas('dev-1', 500, 24)
    const nodo = await listarResumenHistoricoNodo('planta-1', 'nodo-1', 24)
    expect(dispositivo.potenciaReferenciaW).toBe(8123.5)
    expect(nodo.potenciaReferenciaW).toBe(8123.5)
  })

  it('trata X-Potencia-Referencia-W ausente, no numérico o no positivo como sin referencia (T5)', async () => {
    for (const headers of [
      {},
      { 'x-potencia-referencia-w': 'abc' },
      { 'x-potencia-referencia-w': '0' },
      { 'x-potencia-referencia-w': '-5' },
    ]) {
      getMock.mockResolvedValue({ data: [], headers })
      expect((await listarVentanaInstantaneas('dev-1', 500, 24)).potenciaReferenciaW).toBeNull()
      expect(
        (await listarResumenHistoricoNodo('planta-1', 'nodo-1', 24)).potenciaReferenciaW,
      ).toBeNull()
    }
  })

  it('listarEnergiasAgregadas consulta con granularity=day y timezone por defecto', async () => {
    getMock.mockResolvedValue({
      data: [energiaAgregadaPrimerPeriodo, energiaAgregadaValida, energiaAgregadaValida2],
    })
    const resultado = await listarEnergiasAgregadas('dev-1', 'day', 30)
    expect(resultado).toEqual([
      energiaAgregadaPrimerPeriodo,
      energiaAgregadaValida,
      energiaAgregadaValida2,
    ])
    expect(getMock).toHaveBeenCalledWith('/api/v1/telemetria/energy/dev-1', {
      params: {
        granularity: 'day',
        timezone: 'America/Argentina/Buenos_Aires',
        days: 30,
      },
    })
  })

  it('listarEnergiasAgregadas soporta granularidad month y timezone personalizada', async () => {
    getMock.mockResolvedValue({ data: [energiaAgregadaValida] })
    await listarEnergiasAgregadas('dev-1', 'month', 365, 'America/Sao_Paulo')
    expect(getMock).toHaveBeenCalledWith('/api/v1/telemetria/energy/dev-1', {
      params: {
        granularity: 'month',
        timezone: 'America/Sao_Paulo',
        days: 365,
      },
    })
  })

  it('listarAlertas envía filtros y límite', async () => {
    getMock.mockResolvedValue({ data: [alertaValida] })
    await expect(
      listarAlertas({ deviceId: 'dev-1', soloAbiertas: true, limit: 999_999 }),
    ).resolves.toEqual([alertaValida])
    expect(getMock).toHaveBeenCalledWith('/api/v1/alertas', {
      params: { device_id: 'dev-1', solo_abiertas: true, limit: LIMIT_ALERTAS_MAX },
    })
  })

  it('listarAlertas sin opciones aplica límite por defecto', async () => {
    getMock.mockResolvedValue({ data: [] })
    await listarAlertas()
    expect(getMock).toHaveBeenCalledWith('/api/v1/alertas', { params: { limit: 100 } })
  })

  it('resolverAlerta hace POST y parsea', async () => {
    postMock.mockResolvedValue({ data: { ...alertaValida, esta_resuelta: true } })
    await expect(resolverAlerta(1)).resolves.toMatchObject({ id: 1, esta_resuelta: true })
    expect(postMock).toHaveBeenCalledWith('/api/v1/alertas/1/resolver')

    postMock.mockResolvedValue({
      data: { ...alertaValida, esta_resuelta: true, observaciones: 'Ajuste OK' },
    })
    await expect(resolverAlerta(1, 'Ajuste OK')).resolves.toMatchObject({
      id: 1,
      observaciones: 'Ajuste OK',
    })
    expect(postMock).toHaveBeenCalledWith('/api/v1/alertas/1/resolver', {
      observaciones: 'Ajuste OK',
    })
  })

  it('actualizarDispositivo hace PATCH y parsea respuesta', async () => {
    const dispositivoActualizado = {
      ...dispositivoValido,
      nombre: 'Nuevo Nombre',
      ubicacion_tag: 'Nave 5',
    }
    patchMock.mockResolvedValue({ data: dispositivoActualizado })
    await expect(
      actualizarDispositivo('dev-1', { nombre: 'Nuevo Nombre', ubicacion_tag: 'Nave 5' }),
    ).resolves.toEqual(dispositivoActualizado)
    expect(patchMock).toHaveBeenCalledWith('/api/v1/dispositivos/dev-1', {
      nombre: 'Nuevo Nombre',
      ubicacion_tag: 'Nave 5',
    })
  })

  it('calibrarDispositivo usa su propia ruta y lee el orden, que viene como texto', async () => {
    const respuesta = { id: 'dev-1', device_uid: 'x', invertido: true, orden_fases: 'R-T-S' }
    patchMock.mockResolvedValue({ data: respuesta })
    const cambio = { motivo: 'TI al revés', invertido: true }
    await expect(calibrarDispositivo('dev-1', cambio)).resolves.toEqual({
      invertido: true,
      orden_fases: ['R', 'T', 'S'],
    })
    expect(patchMock).toHaveBeenCalledWith('/api/v1/dispositivos/dev-1/calibracion', cambio)
  })

  it('descarta los ítems inválidos de una lista y conserva los válidos', async () => {
    getMock.mockResolvedValue({ data: [{ id: 'no-numero' }, dispositivoValido] })
    await expect(listarDispositivos()).resolves.toEqual([dispositivoValido])
  })

  it('lanza un error legible —no el volcado de Zod— cuando la respuesta no es una lista', async () => {
    getMock.mockResolvedValue({ data: { total: 0 } })
    await expect(listarDispositivos()).rejects.toThrow(
      'Respuesta inesperada del backend (dispositivos)',
    )
  })

  it('lanza un error legible cuando el DTO de latest es inválido', async () => {
    getMock.mockResolvedValue({ data: { device_id: 42 } })
    await expect(obtenerUltimaTelemetria('dev-1')).rejects.toThrow(
      'Respuesta inesperada del backend (telemetria/latest)',
    )
  })
})

describe('listarEnergiasAgregadasConCorte — X-Datos-Desde en energy', () => {
  const fila = { periodo: '2026-10-01', energia_activa_neta_kwh: 12.5 }

  it('devuelve el corte de retención del header x-datos-desde', async () => {
    getMock.mockResolvedValueOnce({
      data: [fila],
      headers: { 'x-datos-desde': '2026-10-02T03:00:00Z' },
    })

    const r = await listarEnergiasAgregadasConCorte('dev-1', 'day', 30)

    expect(r.items).toHaveLength(1)
    expect(r.datosDesde?.toISOString()).toBe('2026-10-02T03:00:00.000Z')
  })

  it('devuelve datosDesde null si el header falta', async () => {
    getMock.mockResolvedValueOnce({ data: [fila], headers: {} })

    const r = await listarEnergiasAgregadasConCorte('dev-1', 'day', 30)

    expect(r.datosDesde).toBeNull()
    expect(r.items).toHaveLength(1)
  })

  it('devuelve datosDesde null si el header no es una fecha, sin lanzar', async () => {
    getMock.mockResolvedValueOnce({ data: [fila], headers: { 'x-datos-desde': 'no-es-fecha' } })

    const r = await listarEnergiasAgregadasConCorte('dev-1', 'day', 30)

    expect(r.datosDesde).toBeNull()
    expect(r.items).toHaveLength(1)
  })

  it('listarEnergiasAgregadas sigue devolviendo solo la lista', async () => {
    getMock.mockResolvedValueOnce({ data: [fila], headers: {} })

    const items = await listarEnergiasAgregadas('dev-1', 'day', 30)

    expect(Array.isArray(items)).toBe(true)
    expect(items).toHaveLength(1)
  })
})
