import { z } from 'zod'

export const CoordenadasLayoutSchema = z.object({
  x_porcentaje: z.number(),
  y_porcentaje: z.number(),
  ancho_porcentaje: z.number(),
  alto_porcentaje: z.number(),
})

export const AreaPlantaSchema = z.object({
  area_id: z.string(),
  nombre: z.string(),
  superficie_m2: z.number().nullable(),
  lineas_count: z.number(),
  dispositivos_activos_count: z.number(),
  dispositivos_total_count: z.number(),
  carga_promedio_kw: z.number(),
  dispositivo_ids: z.array(z.string()).optional(),
  coordenadas_layout: CoordenadasLayoutSchema,
})

export const PlantaAreasSchema = z.object({
  planta_id: z.string(),
  superficie_total_m2: z.number().nullable(),
  areas: z.array(AreaPlantaSchema),
})
