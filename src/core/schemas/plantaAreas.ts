import { z } from 'zod'

export const CoordenadasLayoutSchema = z.object({
  x_porcentaje: z.number(),
  y_porcentaje: z.number(),
  ancho_porcentaje: z.number(),
  alto_porcentaje: z.number(),
})

export const LineaProduccionSchema = z.object({
  linea_id: z.string(),
  nombre: z.string(),
  area_id: z.string(),
  maquina_ids: z.array(z.string()).optional().default([]),
  dispositivo_ids: z.array(z.string()).optional().default([]),
})

export const AreaPlantaSchema = z.object({
  area_id: z.string(),
  nombre: z.string(),
  superficie_m2: z.number().nullable(),
  lineas_count: z.number(),
  lineas: z.array(LineaProduccionSchema).optional(),
  dispositivos_activos_count: z.number(),
  dispositivos_total_count: z.number(),
  carga_promedio_kw: z.number(),
  dispositivo_ids: z.array(z.string()).optional(),
  // Nullable (#101): el backend deja `coordenadas_layout` en null cuando la zona no tiene coordenadas.
  // La zona sigue en la jerarquía; solo no tiene posición en el plano.
  coordenadas_layout: CoordenadasLayoutSchema.nullish(),
})

export const PlantaAreasSchema = z.object({
  planta_id: z.string(),
  superficie_total_m2: z.number().nullable(),
  areas: z.array(AreaPlantaSchema),
})
// Cabecera de la respuesta: las áreas llegan sin validar y se validan una a una (#101).
export const PlantaAreasRespuestaSchema = PlantaAreasSchema.extend({
  areas: z.array(z.unknown()),
})
