import { z } from 'zod'

export const DispositivoSchema = z.object({
  id: z.string(),
  device_uid: z.string(),
  nombre: z.string(),
  modelo: z.string(),
  tipo_instalacion: z.string().nullable().optional(),
  fases_con_ti: z.string().nullable().optional(),
  planta_id: z.string().nullable(),
  area_id: z.string().nullable().optional(),
  nodo_unifilar_id: z.string().nullable().optional(),
  // El backend lo declara `str | None` y puede heredar valores que no son los de la UI (p. ej.
  // `T3-MT` desde la acometida). Un enum acá descartaba el dispositivo entero.
  categoria_tarifaria: z.string().nullable().optional(),
  numero_serie: z.string().nullable(),
  version_hw: z.string().nullable(),
  version_fw: z.string().nullable(),
  ubicacion_tag: z.string().nullable(),
  esta_activo: z.boolean(),
  invertido: z.boolean().optional(),
  orden_fases: z.array(z.string()).nullable().optional(), // Cambio aquí
  estado: z.string(),
  visto_por_ultima_vez: z.string().nullable(),
  creado_en: z.string(),
  actualizado_en: z.string(),
})

/** `PATCH /dispositivos/{id}/calibracion`: acá el orden viene como texto («R-T-S») y no como lista. */
export const CalibracionMedidorSchema = z.object({
  invertido: z.boolean(),
  orden_fases: z
    .string()
    .nullable()
    .transform((orden) => (orden ? orden.split('-') : null)),
})
