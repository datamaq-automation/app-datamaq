import { z } from 'zod'

// `motivo`, `estado` y `nivel` quedan como texto: un valor nuevo del backend no debe voltear la
// pantalla. Las etiquetas están en `features/asistencia/dominio/asistencia.ts`.

export const HallazgoSchema = z.object({
  codigo: z.string(),
  nivel: z.string(),
  texto: z.string(),
  dispositivo_id: z.string().nullable(),
  dispositivo_nombre: z.string().nullable(),
  medido_en: z.string().nullable(),
})

export const DiagnosticoAsistenciaSchema = z.object({
  hallazgos: z.array(HallazgoSchema),
  sugerencia: z.string(),
  evaluado_en: z.string(),
})

export const CasoResumenSchema = z.object({
  id: z.string(),
  planta_id: z.string(),
  planta_nombre: z.string(),
  dispositivo_id: z.string().nullable(),
  dispositivo_nombre: z.string().nullable(),
  motivo: z.string(),
  estado: z.string(),
  creado_en: z.string(),
  actualizado_en: z.string(),
  creado_por_mi: z.boolean(),
})

export const CasoSchema = CasoResumenSchema.extend({
  descripcion: z.string(),
  diagnostico: DiagnosticoAsistenciaSchema,
  /** Solo lo recibe el superadmin. */
  creado_por: z.string().nullable(),
})
