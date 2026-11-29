import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

import { httpClient } from '@/core/http/client'
import { CargaSchema, ConfirmarFirmaRequestSchema } from '@/core/schemas/cargas'
import { confirmarFirmaCarga, listarCargasInferidas } from '@/core/services/cargasService'

const getMock = vi.mocked(httpClient.get)
const postMock = vi.mocked(httpClient.post)

const FECHA = '2026-11-21T12:00:00Z'

function cargaConOrigen(id: string, origen: string | null) {
  return {
    id,
    dispositivo_id: 'dev-1',
    nombre: `Carga ${id}`,
    categoria: 'FUERZA_MOTRIZ',
    naturaleza_electrica: 'MOTOR',
    patron_operacion: 'CICLICO_TERMOSTATICO',
    potencia_nominal_w: null,
    potencia_esperada_w: null,
    firma:
      origen === null
        ? null
        : {
            potencia_w: 37000,
            dispersion_w: 2500,
            origen,
            muestras: 14,
            esta_completa: true,
            es_resistiva: false,
          },
    esta_caracterizada: true,
    activa: true,
    creado_en: FECHA,
    actualizado_en: FECHA,
  }
}

describe('ConfirmarFirmaRequestSchema (#208)', () => {
  it('acepta body vacío y valores null u omitidos', () => {
    expect(ConfirmarFirmaRequestSchema.safeParse({}).success).toBe(true)
    expect(
      ConfirmarFirmaRequestSchema.safeParse({ potencia_nominal_kw: null, tolerancia_kw: null })
        .success,
    ).toBe(true)
  })

  it('acepta números positivos en kW', () => {
    expect(
      ConfirmarFirmaRequestSchema.safeParse({ potencia_nominal_kw: 37, tolerancia_kw: 2.5 })
        .success,
    ).toBe(true)
  })

  it.each([
    ['potencia cero', { potencia_nominal_kw: 0 }],
    ['potencia negativa', { potencia_nominal_kw: -1 }],
    ['tolerancia cero', { tolerancia_kw: 0 }],
    ['campo desconocido', { potencia_nominal_w: 37000 }],
  ])('rechaza %s (el backend responde 422)', (_nombre, body) => {
    expect(ConfirmarFirmaRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('origen CONFIRMADA en la carga (#208)', () => {
  it('una carga con firma CONFIRMADA parsea y no se descarta del catálogo', () => {
    expect(CargaSchema.safeParse(cargaConOrigen('c-1', 'CONFIRMADA')).success).toBe(true)
  })
})

describe('confirmarFirmaCarga (#208)', () => {
  beforeEach(() => {
    getMock.mockReset()
    postMock.mockReset()
  })

  it('hace POST a /api/v1/cargas/{id}/firma/confirmar sin body si no hay ajuste', async () => {
    postMock.mockResolvedValueOnce({ data: cargaConOrigen('c-1', 'CONFIRMADA') } as never)

    const carga = await confirmarFirmaCarga('c-1')

    expect(postMock).toHaveBeenCalledWith('/api/v1/cargas/c-1/firma/confirmar', undefined)
    expect(carga.firma?.origen).toBe('CONFIRMADA')
  })

  it('envía el ajuste de potencia y tolerancia en kW tal cual', async () => {
    postMock.mockResolvedValueOnce({ data: cargaConOrigen('c-1', 'CONFIRMADA') } as never)

    await confirmarFirmaCarga('c-1', { potencia_nominal_kw: 37, tolerancia_kw: 2.5 })

    expect(postMock).toHaveBeenCalledWith('/api/v1/cargas/c-1/firma/confirmar', {
      potencia_nominal_kw: 37,
      tolerancia_kw: 2.5,
    })
  })

  it('codifica el id de la carga en la URL', async () => {
    postMock.mockResolvedValueOnce({ data: cargaConOrigen('a/b', 'CONFIRMADA') } as never)

    await confirmarFirmaCarga('a/b')

    expect(postMock.mock.calls[0]?.[0]).toBe('/api/v1/cargas/a%2Fb/firma/confirmar')
  })

  it('no llama al backend si el ajuste es inválido (kW negativo)', async () => {
    await expect(confirmarFirmaCarga('c-1', { potencia_nominal_kw: -5 })).rejects.toThrow()
    expect(postMock).not.toHaveBeenCalled()
  })

  it('una respuesta que no es una carga lanza error legible', async () => {
    postMock.mockResolvedValueOnce({ data: { detalle: 'algo' } } as never)

    await expect(confirmarFirmaCarga('c-1')).rejects.toThrow(
      'Respuesta inesperada del backend (cargas/firma/confirmar)',
    )
  })

  it('propaga el error HTTP del backend (409 sin firma) sin tragarlo', async () => {
    const error = Object.assign(new Error('conflicto'), { status: 409 })
    postMock.mockRejectedValueOnce(error)

    await expect(confirmarFirmaCarga('c-1')).rejects.toBe(error)
  })
})

describe('listarCargasInferidas (#208)', () => {
  beforeEach(() => {
    getMock.mockReset()
  })

  it('pide las cargas sin device_id y se queda solo con las firmas INFERIDA', async () => {
    getMock.mockResolvedValueOnce({
      data: [
        cargaConOrigen('chapa', 'CHAPA'),
        cargaConOrigen('inferida-1', 'INFERIDA'),
        cargaConOrigen('confirmada', 'CONFIRMADA'),
        cargaConOrigen('sin-firma', null),
        cargaConOrigen('inferida-2', 'INFERIDA'),
      ],
    } as never)

    const inferidas = await listarCargasInferidas()

    expect(getMock.mock.calls[0]?.[0]).toBe('/api/v1/cargas')
    expect(inferidas.map((c) => c.id)).toEqual(['inferida-1', 'inferida-2'])
  })
})
