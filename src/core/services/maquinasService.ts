import { httpClient } from '@/core/http/client'
import { HistogramaPotenciaSchema, MaquinaSchema } from '@/core/schemas/maquina'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import type {
  HistogramaPotencia,
  Maquina,
  MaquinaCreate,
  MaquinaUpdate,
} from '@/core/types/maquina'

export async function listarMaquinas(): Promise<Maquina[]> {
  const { data } = await httpClient.get<unknown>('/api/v1/disponibilidad/maquinas')
  const maquinas = parsearLista(MaquinaSchema, data, 'maquinas')
  // Llegaron máquinas y no se entendió ninguna: una lista vacía se leería como «no hay máquinas».
  if (maquinas.length === 0 && Array.isArray(data) && data.length > 0) {
    throw new Error('Respuesta inesperada del backend (maquinas)')
  }
  return maquinas
}

// Las máquinas inferidas ya no tienen endpoint propio: ver listarCargasInferidas (cargasService).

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
