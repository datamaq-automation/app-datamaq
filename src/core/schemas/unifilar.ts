import { z } from 'zod'

export const TipoNodoUnifilarSchema = z.enum([
  'acometida',
  'transformador',
  'tgbt',
  'interruptor',
  'seccional',
  'capacitor',
  'carga',
])

export const EstadoInterruptorSchema = z.enum(['cerrado', 'abierto', 'trip', 'desconocido'])

export const ModoVisualizacionUnifilarSchema = z.enum(['potencia', 'calidad', 'esquematico'])

export const TrafoInfoSchema = z.object({
  tag: z.string(),
  potencia_kVA: z.number().positive(),
  tension_primaria_V: z.number().positive(),
  tension_secundaria_V: z.number().positive(),
  grupo_conexion: z.string(),
  ucc_porcentaje: z.number().nonnegative(),
  regimen_neutro: z.string(),
})

export const InterruptorCabeceraInfoSchema = z.object({
  tag: z.string(),
  tipo: z.string(),
  in_A: z.number().positive(),
  icu_kA: z.number().positive(),
  estado: EstadoInterruptorSchema,
})

export const BarraTGBTInfoSchema = z.object({
  tag: z.string(),
  tension_nominal_V: z.number().positive(),
  corriente_barra_A: z.number().positive(),
  icw_kA: z.number().positive(),
  frecuencia_hz: z.number().positive(),
  fases: z.string(),
})

export const BancoCapacitoresInfoSchema = z.object({
  tag: z.string(),
  potencia_kvar: z.number().positive(),
  reactancia_desintonia_hz: z.number().positive(),
  in_A: z.number().positive(),
  estado_interruptor: EstadoInterruptorSchema,
})

export const AlimentadorUnifilarSchema = z.object({
  id: z.string(),
  tag: z.string(),
  nombre: z.string(),
  tipo: TipoNodoUnifilarSchema,
  device_uid: z.string().nullable(),
  estado_interruptor: EstadoInterruptorSchema,
  calibre_in_A: z.number().positive(),
  poder_corte_icu_kA: z.number().positive(),
  ratio_tc: z.string().nullable(),
  cable: z.string(),
  longitud_estimada_m: z.number().nonnegative(),
  destino: z.string(),
  orden: z.number(),
})

export const TopologiaUnifilarSchema = z.object({
  planta_id: z.string(),
  nombre_planta: z.string(),
  tension_mt_V: z.number().positive(),
  frecuencia_hz: z.number().positive(),
  trafo: TrafoInfoSchema,
  tgbt: BarraTGBTInfoSchema,
  interruptor_general: InterruptorCabeceraInfoSchema,
  banco_capacitores: BancoCapacitoresInfoSchema,
  alimentadores: z.array(AlimentadorUnifilarSchema),
})
