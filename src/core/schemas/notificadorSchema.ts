import { z } from 'zod'

export const NotificadorEstadoSchema = z.object({
  alarmaActiva: z.boolean(),
  potenciaAdquiridaW: z.number().positive(),
  potenciaContratadaW: z.number().positive(),
  porcentajeUso: z.number().min(0).max(200),
  ultimoEvento: z.coerce.date(),
})

export type NotificadorEstado = z.infer<typeof NotificadorEstadoSchema>

export const alarmaDiagnostico = (estado: NotificadorEstado): string => {
  if (estado.alarmaActiva) {
    return 'DISPARADO'
  }
  return estado.porcentajeUso > 85 ? 'ARMADO' : 'DESACTIVADO'
}
