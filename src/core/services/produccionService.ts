import { ApiError, httpClient } from '@/core/http/client'
import { parsearSeguro } from '@/core/schemas/parseo'
import { ResumenProduccionSchema, type ResumenProduccion } from '@/core/schemas/produccion'
import { logDebug } from '@/shared/utils/logger'

/** null: el backend no ofrece el resumen para esta máquina (incluye backends sin el endpoint). */
export async function obtenerResumenProduccion(
  maquinaId: string,
): Promise<ResumenProduccion | null> {
  try {
    const { data } = await httpClient.get<unknown>(
      `/api/v1/produccion/maquinas/${encodeURIComponent(maquinaId)}/resumen`,
    )
    return parsearSeguro(ResumenProduccionSchema, data, 'produccion/resumen')
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      logDebug('produccion:resumen_no_disponible', { maquinaId })
      return null
    }
    throw err
  }
}
