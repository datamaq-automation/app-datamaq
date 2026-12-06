import { z } from 'zod'

// Contrato de GET /api/v1/produccion/maquinas/{id}/resumen (telemetry#547).
// null = no se sabe; nunca se reemplaza por 0 ni por una unidad supuesta.
const texto = z.string().nullable().default(null)
const numero = z.number().nullable().default(null)

export const ResumenProduccionSchema = z.object({
  maquina_id: z.string(),
  estado: z.enum(['OK', 'SIN_DATOS', 'SIN_EQUIPO']),
  unidad: texto,
  zona_horaria: texto,
  total: z.object({ unidades: numero, leido_en: texto }).nullable().default(null),
  hoy: z
    .object({
      unidades: numero,
      desde: texto,
      hasta: texto,
      base_en: texto,
      lecturas: numero,
      reinicios: numero,
      retrocesos: numero,
    })
    .nullable()
    .default(null),
  ultima_lectura_en: texto,
  hora_confiable: z.boolean().nullable().default(null),
})
export type ResumenProduccion = z.infer<typeof ResumenProduccionSchema>
