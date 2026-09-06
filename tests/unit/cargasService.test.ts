import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}))

import { httpClient } from '@/core/http/client'
import {
  actualizarCarga,
  analizarConsumo,
  corregirIntervalo,
  crearCarga,
  inicializarPresets,
  listarCargas,
  listarIntervalos,
  obtenerAtribucion,
  obtenerPresets,
} from '@/core/services/cargasService'

const getMock = vi.mocked(httpClient.get)
const postMock = vi.mocked(httpClient.post)
const patchMock = vi.mocked(httpClient.patch)

describe('core/services/cargasService', () => {
  const fechaMock = '2026-09-06T12:00:00Z'

  const cargaMock = {
    id: 'carga-uuid-1',
    dispositivo_id: 'dev-1',
    nombre: 'Heladera con Freezer',
    categoria: 'REFRIGERACION',
    naturaleza_electrica: 'MOTOR',
    patron_operacion: 'CICLICO_TERMOSTATICO',
    potencia_nominal_w: 150.0,
    potencia_esperada_w: 120.0,
    firma: {
      potencia_w: 120.0,
      dispersion_w: 15.0,
      potencia_reactiva_var: 90.0,
      factor_potencia: 0.8,
      duracion_encendido_s: 1800.0,
      duracion_encendido_mad_s: 120.0,
      duracion_apagado_s: 2400.0,
      pico_arranque_w: 850.0,
      origen: 'CHAPA',
      muestras: 42,
      medida_en: fechaMock,
      es_resistiva: false,
      esta_completa: true,
    },
    esta_caracterizada: true,
    activa: true,
    creado_en: fechaMock,
    actualizado_en: fechaMock,
  }

  const atribucionMock = {
    dispositivo_id: 'dev-1',
    desde: '2026-08-30T00:00:00Z',
    hasta: '2026-09-06T00:00:00Z',
    energia_total_kwh: 50.0,
    energia_atribuida_kwh: 35.0,
    residual_kwh: 15.0,
    residual_porcentaje: 30.0,
    items: [
      {
        carga_id: 'carga-uuid-1',
        nombre: 'Heladera con Freezer',
        energia_kwh: 35.0,
        porcentaje: 70.0,
        intervalos: 120,
        confianza_media: 0.95,
      },
    ],
    calidad_suficiente: true,
    advertencia: null,
  }

  const intervaloMock = {
    id: 101,
    dispositivo_id: 'dev-1',
    carga_id: null,
    inicio_at: '2026-09-06T10:00:00Z',
    fin_at: '2026-09-06T10:25:00Z',
    duracion_segundos: 1500.0,
    potencia_media_W: 125.0,
    delta_reactiva_VAR: 80.0,
    energia_kwh: 0.052,
    confianza: 0.89,
    origen: 'REGLA',
    esta_atribuido: false,
    corregido_por_usuario_id: null,
    corregido_at: null,
    notas: 'Sugerido por regla: Heladera (89%)',
  }

  beforeEach(() => {
    getMock.mockReset()
    postMock.mockReset()
    patchMock.mockReset()
  })

  it('listarCargas consulta con params y parsea lista', async () => {
    getMock.mockResolvedValue({ data: [cargaMock] })
    const res = await listarCargas('dev-1', true)
    expect(res).toEqual([cargaMock])
    expect(getMock).toHaveBeenCalledWith('/api/v1/cargas', {
      params: { device_id: 'dev-1', solo_activas: true },
    })
  })

  it('obtenerPresets consulta /api/v1/cargas/presets', async () => {
    getMock.mockResolvedValue({ data: [cargaMock] })
    const res = await obtenerPresets()
    expect(res).toEqual([cargaMock])
    expect(getMock).toHaveBeenCalledWith('/api/v1/cargas/presets')
  })

  it('inicializarPresets invoca endpoint con device_id', async () => {
    postMock.mockResolvedValue({ data: [cargaMock] })
    const res = await inicializarPresets('dev-1')
    expect(res).toEqual([cargaMock])
    expect(postMock).toHaveBeenCalledWith('/api/v1/cargas/presets/inicializar', null, {
      params: { device_id: 'dev-1' },
    })
  })

  it('crearCarga envía body y parsea respuesta', async () => {
    postMock.mockResolvedValue({ data: cargaMock })
    const payload = {
      dispositivo_id: 'dev-1',
      nombre: 'Heladera con Freezer',
      categoria: 'REFRIGERACION' as const,
      naturaleza_electrica: 'MOTOR' as const,
      potencia_nominal_w: 150.0,
    }
    const res = await crearCarga(payload)
    expect(res).toEqual(cargaMock)
    expect(postMock).toHaveBeenCalledWith('/api/v1/cargas', payload)
  })

  it('actualizarCarga envía patch a /api/v1/cargas/{id}', async () => {
    patchMock.mockResolvedValue({ data: cargaMock })
    const payload = { nombre: 'Heladera Inverter' }
    const res = await actualizarCarga('carga-uuid-1', payload)
    expect(res).toEqual(cargaMock)
    expect(patchMock).toHaveBeenCalledWith('/api/v1/cargas/carga-uuid-1', payload)
  })

  it('obtenerAtribucion consulta con device_id y dias', async () => {
    getMock.mockResolvedValue({ data: atribucionMock })
    const res = await obtenerAtribucion('dev-1', 7)
    expect(res).toEqual(atribucionMock)
    expect(getMock).toHaveBeenCalledWith('/api/v1/cargas/atribucion', {
      params: { device_id: 'dev-1', dias: 7 },
    })
  })

  it('analizarConsumo envía POST /api/v1/cargas/analisis con query params', async () => {
    const analisisMock = {
      dispositivo_id: 'dev-1',
      desde: '2026-08-30T00:00:00Z',
      hasta: '2026-09-06T00:00:00Z',
      cantidad_lecturas: 2000,
      umbral_escalon_W: 50.0,
      episodios_detectados: 100,
      intervalos_escritos: 100,
      atribuidos: 80,
      no_atribuidos: 20,
      cargas_con_firma: 5,
      advertencia_cadencia: null,
    }
    postMock.mockResolvedValue({ data: analisisMock })
    const res = await analizarConsumo('dev-1', 7)
    expect(res).toEqual(analisisMock)
    expect(postMock).toHaveBeenCalledWith('/api/v1/cargas/analisis', null, {
      params: { device_id: 'dev-1', dias: 7 },
    })
  })

  it('listarIntervalos consulta con filtros y parsea lista', async () => {
    getMock.mockResolvedValue({ data: [intervaloMock] })
    const res = await listarIntervalos('dev-1', 7, true, 50)
    expect(res).toEqual([intervaloMock])
    expect(getMock).toHaveBeenCalledWith('/api/v1/cargas/intervalos', {
      params: {
        device_id: 'dev-1',
        dias: 7,
        solo_no_atribuidos: true,
        limite: 50,
      },
    })
  })

  it('corregirIntervalo envía PATCH a /intervalos/{id}/corregir', async () => {
    const corregido = { ...intervaloMock, carga_id: 'carga-uuid-1', esta_atribuido: true }
    patchMock.mockResolvedValue({ data: corregido })

    const res = await corregirIntervalo(101, {
      carga_id: 'carga-uuid-1',
      notas: 'Confirmación humana',
    })
    expect(res).toEqual(corregido)
    expect(patchMock).toHaveBeenCalledWith('/api/v1/cargas/intervalos/101/corregir', {
      carga_id: 'carga-uuid-1',
      notas: 'Confirmación humana',
    })
  })
})
