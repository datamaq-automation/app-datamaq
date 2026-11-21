import { z } from 'zod'

export const MaquinaSchema = z.object({
  id: z.string(),
  dispositivo_id: z.string(),
  nombre: z.string(),
  umbral_marcha_w: z.number().nullable(),
  ventana_persistencia_lecturas: z.number().int(),
  ventana_persistencia_segundos: z.number(),
  esta_calibrada: z.boolean(),
  creado_en: z.string(),
  actualizado_en: z.string(),
})

export const MaquinaCreateSchema = z.object({
  nombre: z.string().min(1),
  dispositivo_id: z.string().min(1),
})

export const MaquinaUpdateSchema = z.object({
  nombre: z.string().min(1).optional(),
  umbral_marcha_w: z.number().nonnegative().optional(),
  ventana_persistencia_lecturas: z.number().int().min(1).optional(),
  ventana_persistencia_segundos: z.number().nonnegative().optional(),
})

export const HistogramaPotenciaSchema = z.object({
  dispositivo_id: z.string(),
  dias_analizados: z.number().int(),
  cantidad_lecturas: z.number().int(),
  bordes_bins_w: z.array(z.number()),
  frecuencias: z.array(z.number().int()),
  umbral_sugerido_w: z.number().nullable(),
})

export const ConfianzaInferidaSchema = z.enum(['alta', 'media', 'baja'])
export const OrigenMaquinaSchema = z.enum(['INFERIDA', 'CONFIRMADA', 'CAMPANA'])

export const MaquinaInferidaSchema = z.object({
  id: z.string(),
  dispositivo_id: z.string(),
  nombre: z.string(),
  potencia_w: z.number(),
  dispersion_w: z.number().default(0),
  origen: z.enum(['INFERIDA', 'CONFIRMADA', 'CAMPANA']).default('INFERIDA'),
  confianza: z.enum(['alta', 'media', 'baja']),
  muestras: z.number().int(),
})
