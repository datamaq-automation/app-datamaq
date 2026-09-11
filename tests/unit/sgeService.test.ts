import { describe, expect, it, vi } from 'vitest'
import { httpClient } from '@/core/http/client'
import { SGE_PLANTA_EJEMPLO_CATALOGO } from '@/core/constants/sgePlanta EjemploCatalogo'
import { obtenerDocumentacionSge } from '@/features/telemetria/services/sgeService'

describe('sgeService.ts', () => {
  it('retorna articulos validados cuando la API responde exitosamente', async () => {
    const mockData = [
      {
        id: 'sge-test-01',
        titulo: 'Procedimiento Mock',
        categoria: 'operacion',
        rolesPermitidos: ['operador'],
        resumen: 'Resumen mock',
        puntosClave: ['Punto 1'],
        accionesInmediatas: ['Accion 1'],
        referenciaIso: 'Clausula 8.1',
      },
    ]

    const spyGet = vi.spyOn(httpClient, 'get').mockResolvedValueOnce({ data: mockData })
    const res = await obtenerDocumentacionSge('operador')

    expect(res).toEqual(mockData)
    expect(spyGet).toHaveBeenCalledWith('/api/v1/sge/documentacion', {
      params: { rol: 'operador' },
    })
    spyGet.mockRestore()
  })

  it('conmuta silenciosamente al catalogo local si la API falla', async () => {
    const spyGet = vi.spyOn(httpClient, 'get').mockRejectedValueOnce(new Error('Network error'))
    const res = await obtenerDocumentacionSge()

    expect(res).toEqual(SGE_PLANTA_EJEMPLO_CATALOGO)
    spyGet.mockRestore()
  })

  it('conmuta al catalogo local si la respuesta no tiene articulos validos', async () => {
    const spyGet = vi.spyOn(httpClient, 'get').mockResolvedValueOnce({ data: [] })
    const res = await obtenerDocumentacionSge('ingeniero')

    expect(res).toEqual(SGE_PLANTA_EJEMPLO_CATALOGO)
    spyGet.mockRestore()
  })
})
