import { httpClient } from '@/core/http/client'
import { AlertaSchema } from '@/core/schemas/alerta'
import {
  DiagnosticoFasorialSchema,
  type DiagnosticoFasorial,
} from '@/core/schemas/diagnosticoFasorial'
import { CalibracionMedidorSchema, DispositivoSchema } from '@/core/schemas/dispositivo'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import { PlantaSchema } from '@/core/schemas/planta'
import { AreaPlantaSchema, PlantaAreasRespuestaSchema } from '@/core/schemas/plantaAreas'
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
import type { CalibracionMedidor, CambioCalibracion, Dispositivo } from '@/core/types/dispositivo'
import type { Planta } from '@/core/types/planta'
import type { PlantaAreas } from '@/core/types/plantaAreas'
import type {
  NodoResumen,
  NodoResumenHistoricoItem,
  PlantaUnifilar,
} from '@/core/types/plantaUnifilar'
import type {
  EnergiaAgregada,
  LecturaInstantanea,
  TelemetriaLatest,
  VentanaHistorica,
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

/**
 * `hasta` en ISO 8601 UTC sin milisegundos (`2026-09-10T08:00:00Z`), el formato del contrato de
 * los históricos de potencia.
 */
function serializarHasta(hasta: Date): string {
  return hasta.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

/**
 * Corte de retención que el backend informa en `X-Datos-Desde` (axios normaliza los nombres a
 * minúsculas). Ausente (nodo sin medidores frontera) o inválido → `null`: sin corte conocido.
 */
function leerDatosDesde(headers: unknown): Date | null {
  if (typeof headers !== 'object' || headers === null) return null
  const valor = (headers as Record<string, unknown>)['x-datos-desde']
  if (typeof valor !== 'string') return null
  const fecha = new Date(valor)
  return Number.isNaN(fecha.getTime()) ? null : fecha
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

/**
 * Valida la respuesta de áreas de planta zona por zona (#101). Una zona malformada se descarta
 * con log; la cabecera de la planta y las zonas válidas siguen. Sin esto, un solo área rota
 * tiraba la jerarquía entera.
 */
export function parsearAreasTolerante(data: unknown): PlantaAreas {
  const cabecera = parsearSeguro(PlantaAreasRespuestaSchema, data, 'planta_areas')
  return {
    ...cabecera,
    areas: parsearLista(AreaPlantaSchema, cabecera.areas, 'planta_areas.areas'),
  }
}

export async function obtenerAreasPlanta(plantaId?: string): Promise<PlantaAreas> {
  const endpoint = plantaId ? `/api/v1/plantas/${plantaId}/areas` : '/api/v1/planta/areas'
  const { data } = await httpClient.get<unknown>(endpoint)
  return parsearAreasTolerante(data)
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
export async function obtenerResumenNodo(
  plantaId: string,
  nodoId: string,
  periodoDias: number = 30,
  signal?: AbortSignal,
): Promise<NodoResumen> {
  const { data } = await httpClient.get<unknown>(
    `/api/v1/plantas/${plantaId}/unifilar/nodos/${nodoId}/resumen`,
    { params: { periodo_dias: periodoDias }, timeout: 30000, signal },
  )
  return parsearSeguro(NodoResumenSchema, data, 'nodo_resumen')
}

/**
 * Potencia de referencia (P99 de 30 días) que el backend informa en `X-Potencia-Referencia-W` para
 * fijar el eje Y. Ausente, no numérica o no positiva → `null`: el gráfico escala como antes.
 */
function leerPotenciaReferenciaW(headers: unknown): number | null {
  if (typeof headers !== 'object' || headers === null) return null
  const valor = (headers as Record<string, unknown>)['x-potencia-referencia-w']
  if (typeof valor !== 'string' || valor.trim() === '') return null
  const numero = Number(valor)
  return Number.isFinite(numero) && numero > 0 ? numero : null
}
/**
 * Serie histórica agregada de un nodo, para el gráfico de potencia en modo nodo. Con `hasta`, la
 * ventana es `[hasta - hours, hasta]`; sin él, termina ahora.
 */
export async function listarResumenHistoricoNodo(
  plantaId: string,
  nodoId: string,
  hours?: number,
  hasta?: Date | null,
  signal?: AbortSignal,
): Promise<VentanaHistorica<NodoResumenHistoricoItem>> {
  const params: Record<string, number | string> = {}
  if (hours !== undefined) {
    params['hours'] = Math.max(1, Math.ceil(hours))
  }
  if (hasta) params['hasta'] = serializarHasta(hasta)
  const { data, headers } = await httpClient.get<unknown>(
    `/api/v1/plantas/${plantaId}/unifilar/nodos/${nodoId}/resumen/historico`,
    { params, timeout: 30000, signal },
  )
  const items = parsearLista(NodoResumenHistoricoItemSchema, data, 'nodo_resumen_historico')
  return {
    items: [...items].sort((a, b) => a.momento.localeCompare(b.momento)),
    datosDesde: leerDatosDesde(headers),
    potenciaReferenciaW: leerPotenciaReferenciaW(headers),
  }
}

export async function obtenerUltimaTelemetria(deviceId: string): Promise<TelemetriaLatest> {
  const { data } = await httpClient.get<unknown>(`/api/v1/telemetria/latest/${deviceId}`)
  return parsearSeguro(TelemetriaLatestSchema, data, 'telemetria/latest')
}

/**
 * Ventana de instantáneas de un dispositivo para el gráfico de potencia: con `hasta`, la ventana es
 * `[hasta - hours, hasta]` (modo histórico); sin él, termina ahora. Incluye el corte de retención.
 */
export async function listarVentanaInstantaneas(
  deviceId: string,
  limit?: number,
  hours?: number,
  hasta?: Date | null,
): Promise<VentanaHistorica<LecturaInstantanea>> {
  const limite = Math.min(limit ?? LIMIT_TELEMETRIA_DEFAULT, LIMIT_TELEMETRIA_MAX)
  const params: Record<string, number | string> = { limit: limite }
  if (hours !== undefined) {
    // El backend FastAPI valida hours: int >= 1 (ge=1). Para ventanas menores a 1h (ej. 15 min = 0.25h),
    // se pide 1h al backend y la capa de dominio/store de la SPA poda a la ventana requerida.
    params['hours'] = Math.max(1, Math.ceil(hours))
  }
  if (hasta) params['hasta'] = serializarHasta(hasta)
  const { data, headers } = await httpClient.get<unknown>(
    `/api/v1/telemetria/instantaneous/${deviceId}`,
    { params },
  )
  return {
    items: ordenarCronologicamente(
      parsearLista(LecturaInstantaneaSchema, data, 'telemetria/instantaneous'),
    ),
    datosDesde: leerDatosDesde(headers),
    potenciaReferenciaW: leerPotenciaReferenciaW(headers),
  }
}

export async function listarInstantaneas(
  deviceId: string,
  limit?: number,
  hours?: number,
): Promise<LecturaInstantanea[]> {
  const { items } = await listarVentanaInstantaneas(deviceId, limit, hours)
  return items
}

/**
 * Energía agregada con el corte de retención (`X-Datos-Desde`). `days` se acota al corte sin
 * aviso en el body, así que el header es la única forma de titular el período real.
 */
export async function listarEnergiasAgregadasConCorte(
  deviceId: string,
  granularidad: 'day' | 'month',
  days?: number,
  timezone = 'America/Argentina/Buenos_Aires',
): Promise<{ items: EnergiaAgregada[]; datosDesde: Date | null }> {
  const params: Record<string, string | number> = { granularity: granularidad, timezone }
  if (days !== undefined) params['days'] = days
  const { data, headers } = await httpClient.get<unknown>(`/api/v1/telemetria/energy/${deviceId}`, {
    params,
  })
  return {
    items: parsearLista(EnergiaAgregadaSchema, data, 'telemetria/energy/agregada'),
    datosDesde: leerDatosDesde(headers),
  }
}

export async function listarEnergiasAgregadas(
  deviceId: string,
  granularidad: 'day' | 'month',
  days?: number,
  timezone = 'America/Argentina/Buenos_Aires',
): Promise<EnergiaAgregada[]> {
  const { items } = await listarEnergiasAgregadasConCorte(deviceId, granularidad, days, timezone)
  return items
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

/** Solo `superadmin`. El `PATCH` general acepta estos campos pero no los guarda (#328). */
export async function calibrarDispositivo(
  deviceId: string,
  cambio: CambioCalibracion,
): Promise<CalibracionMedidor> {
  const { data } = await httpClient.patch<unknown>(
    `/api/v1/dispositivos/${deviceId}/calibracion`,
    cambio,
  )
  return parsearSeguro(CalibracionMedidorSchema, data, 'dispositivo/calibracion')
}

export async function obtenerDiagnosticoFasorial(deviceId: string): Promise<DiagnosticoFasorial> {
  const { data } = await httpClient.get<unknown>(`/api/v1/telemetria/fases-diagnostico/${deviceId}`)
  return parsearSeguro(DiagnosticoFasorialSchema, data, 'telemetria/fases-diagnostico')
}
