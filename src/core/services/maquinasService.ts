import { httpClient } from '@/core/http/client'
import {
  HistogramaPotenciaSchema,
  MaquinaInferidaSchema,
  MaquinaSchema,
} from '@/core/schemas/maquina'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import type {
  HistogramaPotencia,
  Maquina,
  MaquinaCreate,
  MaquinaInferida,
  MaquinaUpdate,
} from '@/core/types/maquina'

export async function listarMaquinas(): Promise<Maquina[]> {
  const { data } = await httpClient.get<unknown>('/api/v1/disponibilidad/maquinas')
  return parsearLista(MaquinaSchema, data, 'maquinas')
}

export async function listarMaquinasInferidas(): Promise<MaquinaInferida[]> {
  const { data } = await httpClient.get<unknown>('/api/v1/disponibilidad/maquinas/inferidas')
  return parsearLista(MaquinaInferidaSchema, data, 'maquinas/inferidas')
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
