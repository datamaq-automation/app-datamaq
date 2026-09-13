import { httpClient } from '@/core/http/client'
import { AlertaSchema } from '@/core/schemas/alerta'
import {
  DiagnosticoFasorialSchema,
  type DiagnosticoFasorial,
} from '@/core/schemas/diagnosticoFasorial'
import { DispositivoSchema } from '@/core/schemas/dispositivo'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import { PlantaSchema } from '@/core/schemas/planta'
import { PlantaAreasSchema } from '@/core/schemas/plantaAreas'
import {
  NodoResumenHistoricoItemSchema,
  NodoResumenSchema,
  PlantaUnifilarSchema,
} from '@/core/schemas/plantaUnifilar'
import {
  EnergiaAgregadaSchema,
  LecturaInstantaneaSchema,
  TelemetriaLatestSchema,
} from '@/core/schemas/telemetria'
import type { Alerta } from '@/core/types/alerta'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { Planta } from '@/core/types/planta'
import type { PlantaAreas } from '@/core/types/plantaAreas'
import type {
  NodoResumen,
  NodoResumenHistoricoItem,
  PlantaUnifilar,
} from '@/core/types/plantaUnifilar'
import type { EnergiaAgregada, LecturaInstantanea, TelemetriaLatest } from '@/core/types/telemetria'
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

export async function obtenerAreasPlanta(plantaId?: string): Promise<PlantaAreas> {
  const endpoint = plantaId ? `/api/v1/plantas/${plantaId}/areas` : '/api/v1/planta/areas'
  const { data } = await httpClient.get<unknown>(endpoint)
  return parsearSeguro(PlantaAreasSchema, data, 'planta_areas')
}

export async function obtenerNodosUnifilar(plantaId?: string): Promise<PlantaUnifilar> {
  const endpoint = plantaId ? `/api/v1/plantas/${plantaId}/unifilar` : '/api/v1/planta/unifilar'
  const { data } = await httpClient.get<unknown>(endpoint)
  return parsearSeguro(PlantaUnifilarSchema, data, 'planta_unifilar')
}

/**
 * Telemetría agregada de un nodo del unifilar (real o virtual) — suma de los dispositivos aguas
 * abajo, sin duplicar submedición. Ver `NodoResumenSchema` para el detalle del contrato y la
 * advertencia sobre `factor_desplazamiento_total`.
 */
export async function obtenerResumenNodo(plantaId: string, nodoId: string): Promise<NodoResumen> {
  const { data } = await httpClient.get<unknown>(
    `/api/v1/plantas/${plantaId}/unifilar/nodos/${nodoId}/resumen`,
  )
  return parsearSeguro(NodoResumenSchema, data, 'nodo_resumen')
}

/** Serie histórica agregada de un nodo, para el gráfico de potencia en modo nodo. */
export async function listarResumenHistoricoNodo(
  plantaId: string,
  nodoId: string,
  hours?: number,
): Promise<NodoResumenHistoricoItem[]> {
  const params: Record<string, number> = {}
  if (hours !== undefined) {
    params['hours'] = Math.max(1, Math.ceil(hours))
  }
  const { data } = await httpClient.get<unknown>(
    `/api/v1/plantas/${plantaId}/unifilar/nodos/${nodoId}/resumen/historico`,
    { params },
  )
  const items = parsearLista(NodoResumenHistoricoItemSchema, data, 'nodo_resumen_historico')
  return [...items].sort((a, b) => a.momento.localeCompare(b.momento))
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
  if (hours !== undefined) {
    // El backend FastAPI valida hours: int >= 1 (ge=1). Para ventanas menores a 1h (ej. 15 min = 0.25h),
    // se pide 1h al backend y la capa de dominio/store de la SPA poda a la ventana requerida.
    params['hours'] = Math.max(1, Math.ceil(hours))
  }
  const { data } = await httpClient.get<unknown>(`/api/v1/telemetria/instantaneous/${deviceId}`, {
    params,
  })
  return ordenarCronologicamente(
    parsearLista(LecturaInstantaneaSchema, data, 'telemetria/instantaneous'),
  )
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

export async function obtenerDiagnosticoFasorial(deviceId: string): Promise<DiagnosticoFasorial> {
  const { data } = await httpClient.get<unknown>(`/api/v1/telemetria/fases-diagnostico/${deviceId}`)
  return parsearSeguro(DiagnosticoFasorialSchema, data, 'telemetria/fases-diagnostico')
}
