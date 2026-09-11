import { httpClient } from '@/core/http/client'
import { SGE_PLANTA_EJEMPLO_CATALOGO } from '@/core/constants/sgePlanta EjemploCatalogo'
import { SgeDocArticleSchema, type SgeDocArticle } from '@/core/types/sgeDocs'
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

  return SGE_PLANTA_EJEMPLO_CATALOGO
}
