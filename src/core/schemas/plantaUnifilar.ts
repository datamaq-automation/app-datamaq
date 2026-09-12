import { z } from 'zod'

/**
 * Lista plana de nodos del unifilar (no la estructura anidada trafo/tgbt/alimentadores del mock
 * de `src/features/unifilar/data/semillaPlantaGarin.ts`) — confirmado contra el backend real.
 * Se usa solo para resolver nombres legibles de nodo (nivel "Alimentador" del selector
 * jerárquico), no para el diagrama Unifilar completo (`topologiaConfigurada` sigue en `false`).
 */
export const NodoUnifilarSchema = z.object({
  id: z.string(),
  parent_id: z.string().nullable(),
  nombre: z.string(),
  tipo: z.string(),
  device_id: z.string().nullable(),
  es_virtual: z.boolean(),
  orden: z.number(),
})

export const PlantaUnifilarSchema = z.object({
  planta_id: z.string(),
  nombre_planta: z.string(),
  nodos: z.array(NodoUnifilarSchema),
})
