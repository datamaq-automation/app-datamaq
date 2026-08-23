import { z } from 'zod'

import { httpClient } from '@/core/http/client'
import { AlertaSchema } from '@/core/schemas/alerta'
import { DispositivoSchema } from '@/core/schemas/dispositivo'
import { PlanSchema } from '@/core/schemas/plan'
import { PlantaSchema } from '@/core/schemas/planta'
import {
  AcumuladoEnergiaSchema,
  LecturaInstantaneaSchema,
  TelemetriaLatestSchema,
} from '@/core/schemas/telemetria'
import type { Alerta } from '@/core/types/alerta'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { Plan } from '@/core/types/plan'
import type { Planta } from '@/core/types/planta'
import type {
  AcumuladoEnergia,
  LecturaInstantanea,
  TelemetriaLatest,
} from '@/core/types/telemetria'
import {
  LIMIT_ALERTAS_DEFAULT,
  LIMIT_ALERTAS_MAX,
  LIMIT_TELEMETRIA_DEFAULT,
  LIMIT_TELEMETRIA_MAX,
} from '@/shared/config/constants'

export async function listarPlanes(soloPublicos = false): Promise<Plan[]> {
  const { data } = await httpClient.get<unknown>('/api/planes', {
    params: { solo_publicos: soloPublicos },
  })
  return z.array(PlanSchema).parse(data)
}

export async function listarDispositivos(plantaId?: string): Promise<Dispositivo[]> {
  const params = plantaId ? { planta_id: plantaId } : undefined
  const { data } = await httpClient.get<unknown>('/api/dispositivos', { params })
  return z.array(DispositivoSchema).parse(data)
}

export async function listarPlantas(organizacionId?: string): Promise<Planta[]> {
  const params = organizacionId ? { organizacion_id: organizacionId } : undefined
  const { data } = await httpClient.get<unknown>('/api/plantas', { params })
  return z.array(PlantaSchema).parse(data)
}

export async function obtenerDispositivo(deviceId: string): Promise<Dispositivo> {
  const { data } = await httpClient.get<unknown>(`/api/dispositivos/${deviceId}`)
  return DispositivoSchema.parse(data)
}

export async function obtenerUltimaTelemetria(deviceId: string): Promise<TelemetriaLatest> {
  const { data } = await httpClient.get<unknown>(`/api/telemetria/latest/${deviceId}`)
  return TelemetriaLatestSchema.parse(data)
}

export async function listarInstantaneas(
  deviceId: string,
  limit?: number,
  hours?: number,
): Promise<LecturaInstantanea[]> {
  const limite = Math.min(limit ?? LIMIT_TELEMETRIA_DEFAULT, LIMIT_TELEMETRIA_MAX)
  const params: Record<string, number> = { limit: limite }
  if (hours !== undefined) params['hours'] = hours
  const { data } = await httpClient.get<unknown>(`/api/telemetria/instantaneous/${deviceId}`, {
    params,
  })
  return z.array(LecturaInstantaneaSchema).parse(data)
}

export async function listarEnergias(
  deviceId: string,
  limit?: number,
  days?: number,
): Promise<AcumuladoEnergia[]> {
  const limite = Math.min(limit ?? LIMIT_TELEMETRIA_DEFAULT, LIMIT_TELEMETRIA_MAX)
  const params: Record<string, number> = { limit: limite }
  if (days !== undefined) params['days'] = days
  const { data } = await httpClient.get<unknown>(`/api/telemetria/energy/${deviceId}`, {
    params,
  })
  return z.array(AcumuladoEnergiaSchema).parse(data)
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
  const { data } = await httpClient.get<unknown>('/api/alertas', { params })
  return z.array(AlertaSchema).parse(data)
}

export async function resolverAlerta(alertaId: number, observaciones?: string): Promise<Alerta> {
  const { data } =
    observaciones !== undefined
      ? await httpClient.post<unknown>(`/api/alertas/${alertaId}/resolver`, { observaciones })
      : await httpClient.post<unknown>(`/api/alertas/${alertaId}/resolver`)
  return AlertaSchema.parse(data)
}

export async function actualizarDispositivo(
  deviceId: string,
  cambios: Partial<Dispositivo>,
): Promise<Dispositivo> {
  const { data } = await httpClient.patch<unknown>(`/api/dispositivos/${deviceId}`, cambios)
  return DispositivoSchema.parse(data)
}
