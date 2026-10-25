import { describe, it, expect, vi, beforeEach } from 'vitest'
import { obtenerEstadoNotificador } from '@/core/services/tuya.service'
import { httpClient } from '@/core/http/client'

vi.mock('@/core/http/client')

describe('tuya.service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('obtiene el estado del notificador para una planta', async () => {
    const mockEstado = {
      alarmaActiva: false,
      potenciaAdquiridaW: 5000,
      potenciaContratadaW: 10000,
      porcentajeUso: 50,
      ultimoEvento: new Date().toISOString(),
    }

    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: mockEstado })

    const resultado = await obtenerEstadoNotificador('planta-123')

    expect(httpClient.get).toHaveBeenCalledWith('/api/v1/tuya/notificador/estado', {
      params: { planta_id: 'planta-123' },
    })
    expect(resultado.alarmaActiva).toBe(false)
    expect(resultado.potenciaAdquiridaW).toBe(5000)
  })

  it('propaga errores del servidor', async () => {
    vi.mocked(httpClient.get).mockRejectedValueOnce(new Error('Error de conexión'))

    await expect(obtenerEstadoNotificador('planta-123')).rejects.toThrow('Error de conexión')
  })
})
