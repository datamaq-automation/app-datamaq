import { httpClient } from '@/core/http/client'
import { SGE_DEFAULT_CATALOGO } from '@/core/constants/sgeDefaultCatalogo'
import { logError } from '@/shared/utils/logger'
import {
  EstadoCompetenciasUsuarioSchema,
  RegistroCapacitacionSchema,
  SgeDocArticleSchema,
  type EstadoCompetenciasUsuario,
  type RegistroCapacitacion,
  type SgeDocArticle,
} from '@/core/types/sgeDocs'
import { z } from 'zod'

export async function obtenerDocumentacionSge(rol?: string): Promise<SgeDocArticle[]> {
  try {
    const respuesta = rol
      ? await httpClient.get('/api/v1/sge/documentacion', { params: { rol } })
      : await httpClient.get('/api/v1/sge/documentacion')
    const validado = z.array(SgeDocArticleSchema).safeParse(respuesta.data)

    if (validado.success && validado.data.length > 0) {
      return validado.data
    }
  } catch (error) {
    logError('sge:error_cargar_documentacion', { error, rol })
  }

  return SGE_DEFAULT_CATALOGO
}

export async function obtenerMisCompetencias(): Promise<EstadoCompetenciasUsuario | null> {
  try {
    const respuesta = await httpClient.get('/api/v1/sge/competencias/mis-capacitaciones')
    const validado = EstadoCompetenciasUsuarioSchema.safeParse(respuesta.data)
    if (validado.success) {
      return validado.data
    }
  } catch (error) {
    // Retorna null ante error de red o falta de auth para permitir degradación elegante
    logError('sge:error_cargar_competencias', {
      error: error instanceof Error ? error.message : String(error),
    })
  }
  return null
}

export async function registrarAcuseCapacitacion(
  articuloId: string,
  versionDoc: string = '1.0',
  comentarios?: string,
): Promise<RegistroCapacitacion | null> {
  try {
    const payload = { articuloId, versionDoc, comentarios }
    const respuesta = await httpClient.post('/api/v1/sge/competencias/acuse', payload)
    const validado = RegistroCapacitacionSchema.safeParse(respuesta.data)
    if (validado.success) {
      return validado.data
    }
  } catch (error) {
    logError('sge:error_registrar_acuse', {
      articuloId,
      error: error instanceof Error ? error.message : String(error),
    })
  }
  return null
}
