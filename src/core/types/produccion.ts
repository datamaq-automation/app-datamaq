import { z } from 'zod'

export const ModoMedicionSchema = z.enum(['DEDICADA_SECCIONAL', 'AGREGADA_TGBT'])
export type ModoMedicion = z.infer<typeof ModoMedicionSchema>

export const ResultadoSecSchema = z.object({
  maquinaId: z.string(),
  modoMedicion: ModoMedicionSchema,
  periodoInicio: z.string(),
  periodoFin: z.string(),
  energiaTotalKwh: z.number(),
  unidadesProcesadas: z.number(),
  secKwhPorUnidad: z.number().nullable().optional(),
  energiaProductivaKwh: z.number(),
  energiaNoProductivaKwh: z.number(),
  ratioDesperdicioPct: z.number(),
  detalleEstimacion: z.string().nullable().optional(),
})

export type ResultadoSec = z.infer<typeof ResultadoSecSchema>

export interface CalcularSecPayload {
  maquinaId: string
  periodoInicio: string
  periodoFin: string
  energiaKwh: number
  unidadesProduccion: number
  horasActivasProceso: number
  potenciaMediaKw?: number
}
