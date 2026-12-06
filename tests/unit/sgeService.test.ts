import { describe, expect, it, vi } from 'vitest'
import { httpClient } from '@/core/http/client'
import { SGE_DEFAULT_CATALOGO } from '@/core/constants/sgeDefaultCatalogo'
import * as logger from '@/shared/utils/logger'
import {
  obtenerDocumentacionSge,
  obtenerMisCompetencias,
  registrarAcuseCapacitacion,
} from '@/features/telemetria/services/sgeService'

describe('sgeService.ts', () => {
  it('sin rol no envia query param a la API', async () => {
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
    const res = await obtenerDocumentacionSge()

    expect(res).toEqual(mockData)
    expect(spyGet).toHaveBeenCalledWith('/api/v1/sge/documentacion')
    spyGet.mockRestore()
  })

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

  it('registra el error y cae al catalogo local si la API falla', async () => {
    const spyLog = vi.spyOn(logger, 'logError').mockImplementation(() => {})
    const errorRed = new Error('Network error')
    const spyGet = vi.spyOn(httpClient, 'get').mockRejectedValueOnce(errorRed)
    const res = await obtenerDocumentacionSge()

    expect(res).toEqual(SGE_DEFAULT_CATALOGO)
    expect(spyLog).toHaveBeenCalledWith(
      'sge:error_cargar_documentacion',
      expect.objectContaining({ error: errorRed, rol: undefined }),
    )
    spyGet.mockRestore()
    spyLog.mockRestore()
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

  it('registra logError y retorna null si obtenerMisCompetencias falla', async () => {
    const spyLog = vi.spyOn(logger, 'logError').mockImplementation(() => {})
    const errorRed = new Error('Timeout competencias')
    const spyGet = vi.spyOn(httpClient, 'get').mockRejectedValueOnce(errorRed)

    const res = await obtenerMisCompetencias()

    expect(res).toBeNull()
    expect(spyLog).toHaveBeenCalledWith(
      'sge:error_cargar_competencias',
      expect.objectContaining({ error: 'Timeout competencias' }),
    )
    spyGet.mockRestore()
    spyLog.mockRestore()
  })

  it('registra logError sin PII y retorna null si registrarAcuseCapacitacion falla', async () => {
    const spyLog = vi.spyOn(logger, 'logError').mockImplementation(() => {})
    const errorRed = new Error('Error 500 acuse')
    const spyPost = vi.spyOn(httpClient, 'post').mockRejectedValueOnce(errorRed)

    const res = await registrarAcuseCapacitacion('it-en-03', '1.0', 'Comentario privado')

    expect(res).toBeNull()
    expect(spyLog).toHaveBeenCalledWith(
      'sge:error_registrar_acuse',
      expect.objectContaining({ articuloId: 'it-en-03', error: 'Error 500 acuse' }),
    )
    const payloadLog = spyLog.mock.calls[0]?.[1]
    expect(JSON.stringify(payloadLog)).not.toContain('Comentario privado')
    spyPost.mockRestore()
    spyLog.mockRestore()
  })
})
