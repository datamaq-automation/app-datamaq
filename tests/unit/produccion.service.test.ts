import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, httpClient } from '@/core/http/client'
import { obtenerResumenProduccion } from '@/core/services/produccionService'

import { resumenProduccion } from '../produccionFixtures'

describe('produccionService', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('pide el resumen de la máquina y lo valida', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: resumenProduccion() })
    const resumen = await obtenerResumenProduccion('maq/1')
    expect(get).toHaveBeenCalledWith('/api/v1/produccion/maquinas/maq%2F1/resumen')
    expect(resumen?.hoy?.unidades).toBe(1250)
  })

  it('devuelve null si el backend no tiene el endpoint o la máquina (404)', async () => {
    vi.spyOn(httpClient, 'get').mockRejectedValue(new ApiError('no', 404))
    await expect(obtenerResumenProduccion('m')).resolves.toBeNull()
  })

  it('propaga los demás errores', async () => {
    vi.spyOn(httpClient, 'get').mockRejectedValue(new ApiError('falla', 500))
    await expect(obtenerResumenProduccion('m')).rejects.toThrow('falla')
  })

  it('conserva null: unidades y unidad ausentes nunca son 0 ni "bolsas"', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({
      data: { maquina_id: 'm', estado: 'SIN_DATOS', total: {}, hoy: null },
    })
    const resumen = await obtenerResumenProduccion('m')
    expect(resumen?.unidad).toBeNull()
    expect(resumen?.total?.unidades).toBeNull()
    expect(resumen?.hoy).toBeNull()
  })
})
