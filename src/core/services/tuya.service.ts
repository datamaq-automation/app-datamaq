import { httpClient } from '@/core/http/client'
import { NotificadorEstado, NotificadorEstadoSchema } from '@/core/schemas/notificadorSchema'

export async function obtenerEstadoNotificador(plantaId: string): Promise<NotificadorEstado> {
  const response = await httpClient.get<unknown>('/api/v1/tuya/notificador/estado', {
    params: { planta_id: plantaId },
  })
  return NotificadorEstadoSchema.parse(response.data)
}
