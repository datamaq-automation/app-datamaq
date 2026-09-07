import { describe, expect, it, vi } from 'vitest'
import { httpClient } from '@/core/http/client'
import { obtenerMetricasOEE } from '@/core/services/disponibilidadService'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    get: vi.fn(),
  },
}))

describe('disponibilidadService', () => {
  const payloadMock = {
    maquina_id: 'maq-prensa-01',
    periodo_inicio: '2026-08-31T11:15:00Z',
    periodo_fin: '2026-09-07T11:15:00Z',
    tiempo_total_segundos: 604800.0,
    tiempo_marcha_segundos: 423360.0,
    tiempo_parada_programada_segundos: 86400.0,
    tiempo_parada_no_programada_segundos: 95040.0,
    disponibilidad_oee_porcentaje: 81.67,
    mtbf_horas: 46.8,
    mttr_horas: 10.5,
    cantidad_paradas_no_programadas: 4,
    cantidad_paradas_programadas: 2,
    cantidad_ciclos_marcha: 6,
  }

  it('llama al endpoint correcto con parámetros de query y parsea la respuesta', async () => {
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: payloadMock })

    const res = await obtenerMetricasOEE('maq-prensa-01', { dias: 7 })

    expect(httpClient.get).toHaveBeenCalledWith(
      '/api/v1/disponibilidad/maquinas/maq-prensa-01/metricas-oee',
      {
        params: { dias: 7 },
      },
    )
    expect(res.maquina_id).toBe('maq-prensa-01')
    expect(res.disponibilidad_oee_porcentaje).toBe(81.67)
  })

  it('propaga error si la llamada HTTP falla', async () => {
    vi.mocked(httpClient.get).mockRejectedValueOnce(new Error('Network error'))

    await expect(obtenerMetricasOEE('maq-prensa-01')).rejects.toThrow('Network error')
  })
})
