import { httpClient } from '@/core/http/client'
import { MetricasOEEResponseSchema } from '@/core/schemas/disponibilidad'
import { HistogramaPotenciaSchema, MaquinaSchema } from '@/core/schemas/maquina'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import type { MetricasOEEResponse, MetricasOEEFiltro } from '@/core/types/disponibilidad'
import type {
  HistogramaPotencia,
  Maquina,
  MaquinaCreate,
  MaquinaUpdate,
} from '@/core/types/maquina'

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

export async function listarMaquinas(): Promise<Maquina[]> {
  const { data } = await httpClient.get<unknown>('/api/v1/disponibilidad/maquinas')
  return parsearLista(MaquinaSchema, data, 'maquinas')
}

export async function crearMaquina(dto: MaquinaCreate): Promise<Maquina> {
  const { data } = await httpClient.post<unknown>('/api/v1/disponibilidad/maquinas', dto)
  return parsearSeguro(MaquinaSchema, data, 'maquinas/crear')
}

export async function actualizarMaquina(maquinaId: string, dto: MaquinaUpdate): Promise<Maquina> {
  const { data } = await httpClient.patch<unknown>(
    `/api/v1/disponibilidad/maquinas/${encodeURIComponent(maquinaId)}`,
    dto,
  )
  return parsearSeguro(MaquinaSchema, data, 'maquinas/actualizar')
}

export async function obtenerHistograma(
  maquinaId: string,
  dias?: number,
): Promise<HistogramaPotencia> {
  const { data } = await httpClient.get<unknown>(
    `/api/v1/disponibilidad/maquinas/${encodeURIComponent(maquinaId)}/histograma`,
    {
      params: dias !== undefined ? { dias } : undefined,
    },
  )
  return parsearSeguro(HistogramaPotenciaSchema, data, 'maquinas/histograma')
}
