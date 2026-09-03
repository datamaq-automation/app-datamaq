import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  actualizarDispositivo,
  listarAlertas,
  listarDispositivos,
  listarEnergias,
  listarEnergiasAgregadas,
  listarInstantaneas,
  listarPlanes,
  listarPlantas,
  obtenerDispositivo,
  obtenerUltimaTelemetria,
  resolverAlerta,
} from '@/core/services/telemetry'
import { LIMIT_ALERTAS_MAX, LIMIT_TELEMETRIA_MAX } from '@/shared/config/constants'
import {
  acumuladoEnergia,
  alertaValida,
  dispositivoValido,
  energiaAgregadaPrimerPeriodo,
  energiaAgregadaValida,
  energiaAgregadaValida2,
  lecturaInstantanea,
  planValido,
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

  it('listarPlanes parsea arreglo de planes', async () => {
    getMock.mockResolvedValue({ data: [planValido] })
    await expect(listarPlanes(true)).resolves.toEqual([planValido])
    expect(getMock).toHaveBeenCalledWith('/api/v1/planes', { params: { solo_publicos: true } })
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

  it('obtenerDispositivo consulta por id', async () => {
    getMock.mockResolvedValue({ data: dispositivoValido })
    await expect(obtenerDispositivo('dev-1')).resolves.toEqual(dispositivoValido)
    expect(getMock).toHaveBeenCalledWith('/api/v1/dispositivos/dev-1')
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

  it('listarEnergias aplica límite y days', async () => {
    getMock.mockResolvedValue({ data: [acumuladoEnergia] })
    await expect(listarEnergias('dev-1', 50, 7)).resolves.toEqual([acumuladoEnergia])
    expect(getMock).toHaveBeenCalledWith('/api/v1/telemetria/energy/dev-1', {
      params: { limit: 50, days: 7 },
    })
  })

  it('listarEnergias aplica límite por defecto sin days', async () => {
    getMock.mockResolvedValue({ data: [] })
    await listarEnergias('dev-1')
    expect(getMock).toHaveBeenCalledWith('/api/v1/telemetria/energy/dev-1', {
      params: { limit: 100 },
    })
  })

  it('listarEnergias normaliza a orden cronológico ascendente', async () => {
    const vieja = { ...acumuladoEnergia, id: 1, registrado_en: '2026-08-17T08:00:00Z' }
    const media = { ...acumuladoEnergia, id: 2, registrado_en: '2026-08-17T10:00:00Z' }
    const nueva = { ...acumuladoEnergia, id: 3, registrado_en: '2026-08-17T12:00:00Z' }
    // El backend responde descendente (más reciente primero)
    getMock.mockResolvedValue({ data: [nueva, media, vieja] })

    const resultado = await listarEnergias('dev-1')
    expect(resultado.map((e) => e.registrado_en)).toEqual([
      '2026-08-17T08:00:00Z',
      '2026-08-17T10:00:00Z',
      '2026-08-17T12:00:00Z',
    ])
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
