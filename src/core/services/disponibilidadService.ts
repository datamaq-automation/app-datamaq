import { httpClient } from '@/core/http/client'
import { MetricasOEEResponseSchema } from '@/core/schemas/disponibilidad'
import { parsearSeguro } from '@/core/schemas/parseo'
import type { MetricasOEEResponse, MetricasOEEFiltro } from '@/core/types/disponibilidad'

export async function obtenerMetricasOEE(
  maquinaId: string,
  filtro?: MetricasOEEFiltro,
): Promise<MetricasOEEResponse> {
  const params: Record<string, unknown> = {}
  if (filtro?.dias !== undefined) params['dias'] = filtro.dias
  if (filtro?.desde !== undefined) params['desde'] = filtro.desde
  if (filtro?.hasta !== undefined) params['hasta'] = filtro.hasta

  const { data } = await httpClient.get<unknown>(
    `/api/v1/disponibilidad/maquinas/${encodeURIComponent(maquinaId)}/metricas-oee`,
    {
      params: Object.keys(params).length > 0 ? params : undefined,
    },
  )

  return parsearSeguro(MetricasOEEResponseSchema, data, 'metricas_oee')
}
