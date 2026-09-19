import { httpClient } from '@/core/http/client'
import { SGE_DEFAULT_CATALOGO } from '@/core/constants/sgeDefaultCatalogo'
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
    const params = rol ? { rol } : {}
    const respuesta = await httpClient.get('/api/v1/sge/documentacion', { params })
    const validado = z.array(SgeDocArticleSchema).safeParse(respuesta.data)

    if (validado.success && validado.data.length > 0) {
      return validado.data
    }
  } catch (_error) {
    // Fallback silencioso y resiliente al catálogo estático procesado localmente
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
  } catch (_error) {
    // Retorna null ante error de red o falta de auth para permitir degradación elegante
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
  } catch (_error) {
    // Error al registrar acuse
  }
  return null
}
