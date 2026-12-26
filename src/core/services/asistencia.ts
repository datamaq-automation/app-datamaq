import { httpClient } from '@/core/http/client'
import {
  CasoResumenSchema,
  CasoSchema,
  ConversacionSchema,
  DiagnosticoAsistenciaSchema,
  InicioAsistenciaSchema,
  SinLeerSchema,
} from '@/core/schemas/asistencia'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import type {
  Caso,
  CasoResumen,
  ContextoConversacion,
  Conversacion,
  DiagnosticoAsistencia,
  EstadoCaso,
  InicioAsistencia,
  PedidoCaso,
  PedidoDiagnostico,
  PedidoMensaje,
  PedidoMensajeCaso,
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

/** Saludo y primeras opciones del asistente. 404 o `disponible=false`: no hay chat. */
export async function obtenerInicio(): Promise<InicioAsistencia> {
  const { data } = await httpClient.get<unknown>(`${BASE}/inicio`)
  return parsearSeguro(InicioAsistenciaSchema, data, 'inicio de asistencia')
}

/**
 * Primer mensaje al asistente. Recién acá se guarda algo. Con una sin terminar, el servidor sigue en
 * esa, salvo con `nueva`: la cierra y abre otra. Si la atiende una persona, 409 `conversacion_con_persona`.
 */
export async function iniciarConversacion(
  pedido: PedidoMensaje & { contexto?: ContextoConversacion; nueva?: true },
): Promise<Conversacion> {
  const { data } = await httpClient.post<unknown>(`${BASE}/conversaciones`, pedido)
  return parsearSeguro(ConversacionSchema, data, 'conversación de asistencia')
}

export async function obtenerConversacion(id: string): Promise<Conversacion> {
  const { data } = await httpClient.get<unknown>(`${BASE}/conversaciones/${encodeURIComponent(id)}`)
  return parsearSeguro(ConversacionSchema, data, 'conversación de asistencia')
}

/** Vuelve con lo que contestó el asistente. */
export async function responderConversacion(
  id: string,
  pedido: PedidoMensaje,
): Promise<Conversacion> {
  const { data } = await httpClient.post<unknown>(
    `${BASE}/conversaciones/${encodeURIComponent(id)}/mensajes`,
    pedido,
  )
  return parsearSeguro(ConversacionSchema, data, 'conversación de asistencia')
}

/** Cuántos casos tienen respuestas de DataMaq sin leer. */
export async function contarSinLeer(): Promise<number> {
  const { data } = await httpClient.get<unknown>(`${BASE}/sin-leer`)
  return parsearSeguro(SinLeerSchema, data, 'respuestas sin leer').casos
}

/** Devuelve el caso entero: si estaba resuelto, vuelve reabierto. */
export async function enviarMensaje(id: string, pedido: PedidoMensajeCaso): Promise<Caso> {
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

/** Igual que en el caso: una persona puede contestar antes de que haya uno. */
export async function marcarConversacionLeida(id: string, hastaMensajeId: string): Promise<void> {
  await httpClient.post(`${BASE}/conversaciones/${encodeURIComponent(id)}/leido`, {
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
