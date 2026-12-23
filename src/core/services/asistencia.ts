import { httpClient } from '@/core/http/client'
import {
  CasoResumenSchema,
  CasoSchema,
  DiagnosticoAsistenciaSchema,
} from '@/core/schemas/asistencia'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import type {
  Caso,
  CasoResumen,
  DiagnosticoAsistencia,
  EstadoCaso,
  PedidoCaso,
  PedidoDiagnostico,
  PedidoMensaje,
} from '@/core/types/asistencia'

const BASE = '/api/v1/asistencia'

/** `topic` de `/ws/live` que avisa que una conversación cambió. */
export const TOPICO_CONVERSACION = 'asistencia/conversacion'

/** Cuántos casos trae el listado, del más nuevo al más viejo. */
export const LIMITE_CASOS = 50

/** Revisa la planta o el equipo. No guarda nada. */
export async function diagnosticar(pedido: PedidoDiagnostico): Promise<DiagnosticoAsistencia> {
  const { data } = await httpClient.post<unknown>(`${BASE}/diagnosticos`, pedido)
  return parsearSeguro(DiagnosticoAsistenciaSchema, data, 'diagnóstico de asistencia')
}

export async function crearCaso(pedido: PedidoCaso): Promise<Caso> {
  const { data } = await httpClient.post<unknown>(`${BASE}/casos`, pedido)
  return parsearSeguro(CasoSchema, data, 'caso de asistencia')
}

export async function listarCasos(estado?: EstadoCaso): Promise<CasoResumen[]> {
  const { data } = await httpClient.get<unknown>(`${BASE}/casos`, {
    params: { limite: LIMITE_CASOS, ...(estado && { estado }) },
  })
  return parsearLista(CasoResumenSchema, data, 'casos de asistencia')
}

export async function obtenerCaso(id: string): Promise<Caso> {
  const { data } = await httpClient.get<unknown>(`${BASE}/casos/${encodeURIComponent(id)}`)
  return parsearSeguro(CasoSchema, data, 'caso de asistencia')
}

/** Devuelve el caso entero: si estaba resuelto, vuelve reabierto. */
export async function enviarMensaje(id: string, pedido: PedidoMensaje): Promise<Caso> {
  const { data } = await httpClient.post<unknown>(
    `${BASE}/casos/${encodeURIComponent(id)}/mensajes`,
    pedido,
  )
  return parsearSeguro(CasoSchema, data, 'caso de asistencia')
}

/** Marca leídas las respuestas hasta ese mensaje: una que llegue mientras tanto sigue sin leer. */
export async function marcarLeido(id: string, hastaMensajeId: string): Promise<void> {
  await httpClient.post(`${BASE}/casos/${encodeURIComponent(id)}/leido`, {
    hasta_mensaje_id: hastaMensajeId,
  })
}

/** Solo superadmin. */
export async function cambiarEstadoCaso(id: string, estado: EstadoCaso): Promise<Caso> {
  const { data } = await httpClient.patch<unknown>(`${BASE}/casos/${encodeURIComponent(id)}`, {
    estado,
  })
  return parsearSeguro(CasoSchema, data, 'caso de asistencia')
}
