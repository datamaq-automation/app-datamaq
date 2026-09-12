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
  numero_serie: z.string().nullable(),
  version_hw: z.string().nullable(),
  version_fw: z.string().nullable(),
  ubicacion_tag: z.string().nullable(),
  esta_activo: z.boolean(),
  estado: z.string(),
  visto_por_ultima_vez: z.string().nullable(),
  creado_en: z.string(),
  actualizado_en: z.string(),
})
