import { describe, expect, it, vi } from 'vitest'
import { httpClient } from '@/core/http/client'
import { SGE_DEFAULT_CATALOGO } from '@/core/constants/sgeDefaultCatalogo'
import {
  obtenerDocumentacionSge,
  obtenerMisCompetencias,
  registrarAcuseCapacitacion,
} from '@/features/telemetria/services/sgeService'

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

    expect(res).toEqual(SGE_DEFAULT_CATALOGO)
    spyGet.mockRestore()
  })

  it('conmuta al catalogo local si la respuesta no tiene articulos validos', async () => {
    const spyGet = vi.spyOn(httpClient, 'get').mockResolvedValueOnce({ data: [] })
    const res = await obtenerDocumentacionSge('ingeniero')

    expect(res).toEqual(SGE_DEFAULT_CATALOGO)
    spyGet.mockRestore()
  })

  it('obtiene el estado de competencias del usuario autenticado', async () => {
    const mockCompetencias = {
      usuarioId: 'usr-1',
      rolUsuario: 'operador',
      capacitacionesCompletadas: [
        {
          id: 'reg-1',
          usuarioId: 'usr-1',
          articuloId: 'sge-test-01',
          rolUsuario: 'operador',
          fechaCompletado: '2026-09-19T00:00:00Z',
          versionDoc: '1.0',
        },
      ],
      capacitacionesPendientes: [],
      porcentajeCumplimiento: 100,
    }

    const spyGet = vi.spyOn(httpClient, 'get').mockResolvedValueOnce({ data: mockCompetencias })
    const res = await obtenerMisCompetencias()

    expect(res).toEqual(mockCompetencias)
    expect(spyGet).toHaveBeenCalledWith('/api/v1/sge/competencias/mis-capacitaciones')
    spyGet.mockRestore()
  })

  it('registra acuse de capacitacion exitosamente', async () => {
    const mockRegistro = {
      id: 'reg-2',
      usuarioId: 'usr-1',
      articuloId: 'it-en-03',
      rolUsuario: 'operador',
      fechaCompletado: '2026-09-19T06:00:00Z',
      versionDoc: '1.0',
      comentarios: 'Conforme',
    }

    const spyPost = vi.spyOn(httpClient, 'post').mockResolvedValueOnce({ data: mockRegistro })
    const res = await registrarAcuseCapacitacion('it-en-03', '1.0', 'Conforme')

    expect(res).toEqual(mockRegistro)
    expect(spyPost).toHaveBeenCalledWith('/api/v1/sge/competencias/acuse', {
      articuloId: 'it-en-03',
      versionDoc: '1.0',
      comentarios: 'Conforme',
    })
    spyPost.mockRestore()
  })
})
