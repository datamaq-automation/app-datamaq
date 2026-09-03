import { httpClient } from '@/core/http/client'
import { AlertaSchema } from '@/core/schemas/alerta'
import { DispositivoSchema } from '@/core/schemas/dispositivo'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import { PlanSchema } from '@/core/schemas/plan'
import { PlantaSchema } from '@/core/schemas/planta'
import {
  AcumuladoEnergiaSchema,
  EnergiaAgregadaSchema,
  LecturaInstantaneaSchema,
  TelemetriaLatestSchema,
} from '@/core/schemas/telemetria'
import type { Alerta } from '@/core/types/alerta'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { Plan } from '@/core/types/plan'
import type { Planta } from '@/core/types/planta'
import type {
  AcumuladoEnergia,
  EnergiaAgregada,
  LecturaInstantanea,
  TelemetriaLatest,
} from '@/core/types/telemetria'
import {
  LIMIT_ALERTAS_DEFAULT,
  LIMIT_ALERTAS_MAX,
  LIMIT_TELEMETRIA_DEFAULT,
  LIMIT_TELEMETRIA_MAX,
} from '@/shared/config/constants'

/**
 * Normaliza una serie temporal a orden cronológico ascendente.
 *
 * El backend responde las lecturas en orden descendente (más reciente primero). Los gráficos
 * asumen ascendente para trazar el tiempo de izquierda a derecha. `registrado_en` es ISO 8601
 * en UTC, por lo que la comparación lexicográfica equivale a la cronológica.
 */
function ordenarCronologicamente<T extends { registrado_en: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.registrado_en.localeCompare(b.registrado_en))
}

export async function listarPlanes(soloPublicos = false): Promise<Plan[]> {
  const { data } = await httpClient.get<unknown>('/api/v1/planes', {
    params: { solo_publicos: soloPublicos },
  })
  return parsearLista(PlanSchema, data, 'planes')
}

export async function listarDispositivos(plantaId?: string): Promise<Dispositivo[]> {
  const params = plantaId ? { planta_id: plantaId } : undefined
  const { data } = await httpClient.get<unknown>('/api/v1/dispositivos', { params })
  return parsearLista(DispositivoSchema, data, 'dispositivos')
}

export async function listarPlantas(organizacionId?: string): Promise<Planta[]> {
  const params = organizacionId ? { organizacion_id: organizacionId } : undefined
  const { data } = await httpClient.get<unknown>('/api/v1/plantas', { params })
  return parsearLista(PlantaSchema, data, 'plantas')
}

export async function obtenerDispositivo(deviceId: string): Promise<Dispositivo> {
  const { data } = await httpClient.get<unknown>(`/api/v1/dispositivos/${deviceId}`)
  return parsearSeguro(DispositivoSchema, data, 'dispositivo')
}

export async function obtenerUltimaTelemetria(deviceId: string): Promise<TelemetriaLatest> {
  const { data } = await httpClient.get<unknown>(`/api/v1/telemetria/latest/${deviceId}`)
  return parsearSeguro(TelemetriaLatestSchema, data, 'telemetria/latest')
}

export async function listarInstantaneas(
  deviceId: string,
  limit?: number,
  hours?: number,
): Promise<LecturaInstantanea[]> {
  const limite = Math.min(limit ?? LIMIT_TELEMETRIA_DEFAULT, LIMIT_TELEMETRIA_MAX)
  const params: Record<string, number> = { limit: limite }
  if (hours !== undefined) params['hours'] = hours
  const { data } = await httpClient.get<unknown>(`/api/v1/telemetria/instantaneous/${deviceId}`, {
    params,
  })
  return ordenarCronologicamente(
    parsearLista(LecturaInstantaneaSchema, data, 'telemetria/instantaneous'),
  )
}

export async function listarEnergias(
  deviceId: string,
  limit?: number,
  days?: number,
): Promise<AcumuladoEnergia[]> {
  const limite = Math.min(limit ?? LIMIT_TELEMETRIA_DEFAULT, LIMIT_TELEMETRIA_MAX)
  const params: Record<string, number> = { limit: limite }
  if (days !== undefined) params['days'] = days
  const { data } = await httpClient.get<unknown>(`/api/v1/telemetria/energy/${deviceId}`, {
    params,
  })
  return ordenarCronologicamente(parsearLista(AcumuladoEnergiaSchema, data, 'telemetria/energy'))
}

export async function listarEnergiasAgregadas(
  deviceId: string,
  granularidad: 'day' | 'month',
  days?: number,
  timezone = 'America/Argentina/Buenos_Aires',
): Promise<EnergiaAgregada[]> {
  const params: Record<string, string | number> = { granularity: granularidad, timezone }
  if (days !== undefined) params['days'] = days
  const { data } = await httpClient.get<unknown>(`/api/v1/telemetria/energy/${deviceId}`, {
    params,
  })
  return parsearLista(EnergiaAgregadaSchema, data, 'telemetria/energy/agregada')
}

export interface OpcionesListarAlertas {
  deviceId?: string
  soloAbiertas?: boolean
  limit?: number
}

export async function listarAlertas(opciones?: OpcionesListarAlertas): Promise<Alerta[]> {
  const params: Record<string, string | number | boolean> = {}
  if (opciones?.deviceId) params['device_id'] = opciones.deviceId
  if (opciones?.soloAbiertas !== undefined) params['solo_abiertas'] = opciones.soloAbiertas
  params['limit'] = Math.min(opciones?.limit ?? LIMIT_ALERTAS_DEFAULT, LIMIT_ALERTAS_MAX)
  const { data } = await httpClient.get<unknown>('/api/v1/alertas', { params })
  return parsearLista(AlertaSchema, data, 'alertas')
}

export async function resolverAlerta(alertaId: number, observaciones?: string): Promise<Alerta> {
  const { data } =
    observaciones !== undefined
      ? await httpClient.post<unknown>(`/api/v1/alertas/${alertaId}/resolver`, { observaciones })
      : await httpClient.post<unknown>(`/api/v1/alertas/${alertaId}/resolver`)
  return parsearSeguro(AlertaSchema, data, 'alerta/resolver')
}

export async function actualizarDispositivo(
  deviceId: string,
  cambios: Partial<Dispositivo>,
): Promise<Dispositivo> {
  const { data } = await httpClient.patch<unknown>(`/api/v1/dispositivos/${deviceId}`, cambios)
  return parsearSeguro(DispositivoSchema, data, 'dispositivo/actualizar')
}
