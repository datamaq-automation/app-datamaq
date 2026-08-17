import { z } from 'zod'

export const DispositivoSchema = z.object({
  id: z.string(),
  device_uid: z.string(),
  nombre: z.string(),
  modelo: z.string(),
  planta_id: z.string().nullable(),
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
