import { httpClient } from '@/core/http/client'
import {
  AnalisisConsumoSchema,
  AtribucionConsumoSchema,
  CargaSchema,
  ConfirmarFirmaRequestSchema,
  IntervaloActividadSchema,
} from '@/core/schemas/cargas'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import type {
  AnalisisConsumo,
  AtribucionConsumo,
  Carga,
  CargaCreate,
  CargaUpdate,
  ConfirmarFirmaRequest,
  CorregirIntervaloRequest,
  IntervaloActividad,
} from '@/core/types/cargas'

export async function listarCargas(deviceId?: string, soloActivas?: boolean): Promise<Carga[]> {
  const params: Record<string, unknown> = {}
  if (deviceId !== undefined) params['device_id'] = deviceId
  if (soloActivas !== undefined) params['solo_activas'] = soloActivas

  const { data } = await httpClient.get<unknown>('/api/v1/cargas', {
    params: Object.keys(params).length > 0 ? params : undefined,
  })
  return parsearLista(CargaSchema, data, 'cargas')
}

export async function obtenerPresets(): Promise<Carga[]> {
  const { data } = await httpClient.get<unknown>('/api/v1/cargas/presets')
  return parsearLista(CargaSchema, data, 'cargas/presets')
}

export async function inicializarPresets(deviceId: string): Promise<Carga[]> {
  const { data } = await httpClient.post<unknown>('/api/v1/cargas/presets/inicializar', null, {
    params: { device_id: deviceId },
  })
  return parsearLista(CargaSchema, data, 'cargas/presets/inicializar')
}

export async function crearCarga(dto: CargaCreate): Promise<Carga> {
  const { data } = await httpClient.post<unknown>('/api/v1/cargas', dto)
  return parsearSeguro(CargaSchema, data, 'cargas/crear')
}

export async function actualizarCarga(cargaId: string, dto: CargaUpdate): Promise<Carga> {
  const { data } = await httpClient.patch<unknown>(`/api/v1/cargas/${cargaId}`, dto)
  return parsearSeguro(CargaSchema, data, 'cargas/actualizar')
}

export async function obtenerAtribucion(
  deviceId: string,
  dias?: number,
): Promise<AtribucionConsumo> {
  const params: Record<string, unknown> = { device_id: deviceId }
  if (dias !== undefined) params['dias'] = dias

  const { data } = await httpClient.get<unknown>('/api/v1/cargas/atribucion', { params })
  return parsearSeguro(AtribucionConsumoSchema, data, 'cargas/atribucion')
}

export async function analizarConsumo(deviceId: string, dias?: number): Promise<AnalisisConsumo> {
  const params: Record<string, unknown> = { device_id: deviceId }
  if (dias !== undefined) params['dias'] = dias

  const { data } = await httpClient.post<unknown>('/api/v1/cargas/analisis', null, { params })
  return parsearSeguro(AnalisisConsumoSchema, data, 'cargas/analisis')
}

export async function listarIntervalos(
  deviceId: string,
  dias?: number,
  soloNoAtribuidos?: boolean,
  limite?: number,
): Promise<IntervaloActividad[]> {
  const params: Record<string, unknown> = { device_id: deviceId }
  if (dias !== undefined) params['dias'] = dias
  if (soloNoAtribuidos !== undefined) params['solo_no_atribuidos'] = soloNoAtribuidos
  if (limite !== undefined) params['limite'] = limite

  const { data } = await httpClient.get<unknown>('/api/v1/cargas/intervalos', { params })
  return parsearLista(IntervaloActividadSchema, data, 'cargas/intervalos')
}

export async function corregirIntervalo(
  intervaloId: number,
  dto: CorregirIntervaloRequest,
): Promise<IntervaloActividad> {
  const { data } = await httpClient.patch<unknown>(
    `/api/v1/cargas/intervalos/${intervaloId}/corregir`,
    dto,
  )
  return parsearSeguro(IntervaloActividadSchema, data, 'cargas/intervalos/corregir')
}

/**
 * Confirma la firma INFERIDA de una carga (#208): pasa a CONFIRMADA. El body es opcional; con
 * `ajuste` el operador reemplaza la potencia nominal o la tolerancia (kW). Responde 200 también si
 * la firma ya era CONFIRMADA (idempotente). Errores: 403 sin rol de escritura, 404 carga ajena o
 * inexistente, 409 sin firma o firma CHAPA/CAMPANA, 422 ajuste inválido (lo lanza httpClient).
 */
export async function confirmarFirmaCarga(
  cargaId: string,
  ajuste?: ConfirmarFirmaRequest,
): Promise<Carga> {
  const cuerpo = ajuste !== undefined ? ConfirmarFirmaRequestSchema.parse(ajuste) : undefined
  const { data } = await httpClient.post<unknown>(
    `/api/v1/cargas/${encodeURIComponent(cargaId)}/firma/confirmar`,
    cuerpo,
  )
  return parsearSeguro(CargaSchema, data, 'cargas/firma/confirmar')
}

/**
 * Firmas inferidas por el motor que todavía no confirmó un operador. No hay endpoint dedicado:
 * `GET /api/v1/cargas` sin `device_id` ya devuelve solo las cargas de la organización del token
 * (cargas_router.py), y de ahí se filtra `firma.origen === 'INFERIDA'`. El id de la carga es el
 * que se confirma con `confirmarFirmaCarga`.
 */
export async function listarCargasInferidas(): Promise<Carga[]> {
  const cargas = await listarCargas()
  return cargas.filter((c) => c.firma?.origen === 'INFERIDA')
}
