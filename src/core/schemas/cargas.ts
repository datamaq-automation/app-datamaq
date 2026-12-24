import { z } from 'zod'

export const CategoriaCargaSchema = z.enum([
  'REFRIGERACION',
  'COCCION',
  'CALENTAMIENTO_AGUA',
  'LAVADO',
  'ILUMINACION',
  'CLIMATIZACION',
  'FUERZA_MOTRIZ',
  'OTROS',
])

export const NaturalezaElectricaSchema = z.enum(['RESISTIVA', 'MOTOR', 'ELECTRONICA', 'MIXTA'])

export const PatronOperacionSchema = z.enum([
  'CICLICO_TERMOSTATICO',
  'MANUAL_PULSO',
  'MANUAL_PROLONGADO',
  'PROGRAMADO_SECUENCIAL',
  'CONTINUO_DIARIO',
  'INDETERMINADO',
])

export const OrigenClasificacionCargaSchema = z.enum(['REGLA', 'CORRECCION_HUMANA'])

// Fuente de verdad: `OrigenFirma` de datamaq-telemetry (domain/cargas/value_objects.py). #99
// CONFIRMADA: la firma INFERIDA que confirmó un operador (POST /cargas/{id}/firma/confirmar, #208).
export const OrigenFirmaSchema = z.enum(['CHAPA', 'CAMPANA', 'INFERIDA', 'CONFIRMADA'])

export const FirmaCargaSchema = z.object({
  potencia_w: z.number(),
  dispersion_w: z.number().default(0.0),
  potencia_reactiva_var: z.number().nullable().default(null),
  factor_potencia: z.number().nullable().default(null),
  duracion_encendido_s: z.number().nullable().default(null),
  duracion_encendido_mad_s: z.number().nullable().default(null),
  duracion_apagado_s: z.number().nullable().default(null),
  pico_arranque_w: z.number().nullable().default(null),
  origen: OrigenFirmaSchema.default('CHAPA'),
  muestras: z.number().int().default(0),
  medida_en: z.string().nullable().default(null),
  es_resistiva: z.boolean().default(false),
  esta_completa: z.boolean().default(false),
})

export const CargaSchema = z.object({
  id: z.string(),
  dispositivo_id: z.string(),
  nombre: z.string().min(1),
  categoria: CategoriaCargaSchema,
  naturaleza_electrica: NaturalezaElectricaSchema,
  patron_operacion: PatronOperacionSchema,
  potencia_nominal_w: z.number().nullable().default(null),
  potencia_esperada_w: z.number().nullable().default(null),
  firma: FirmaCargaSchema.nullable().default(null),
  esta_caracterizada: z.boolean(),
  activa: z.boolean(),
  creado_en: z.string(),
  actualizado_en: z.string(),
})

export const CargaCreateSchema = z.object({
  dispositivo_id: z.string(),
  nombre: z.string().min(1),
  categoria: CategoriaCargaSchema.default('OTROS'),
  naturaleza_electrica: NaturalezaElectricaSchema.default('MIXTA'),
  potencia_nominal_w: z.number().positive().nullable().optional(),
})

export const CargaUpdateSchema = z.object({
  nombre: z.string().min(1).optional(),
  categoria: CategoriaCargaSchema.optional(),
  naturaleza_electrica: NaturalezaElectricaSchema.optional(),
  patron_operacion: PatronOperacionSchema.optional(),
  potencia_nominal_w: z.number().positive().nullable().optional(),
  activa: z.boolean().optional(),
})

export const ItemAtribucionSchema = z.object({
  carga_id: z.string().nullable().default(null),
  nombre: z.string(),
  energia_kwh: z.number(),
  porcentaje: z.number(),
  intervalos: z.number().int(),
  confianza_media: z.number().nullable().default(null),
})

export const AtribucionConsumoSchema = z.object({
  dispositivo_id: z.string(),
  desde: z.string(),
  hasta: z.string(),
  energia_total_kwh: z.number().nullable().default(null),
  energia_atribuida_kwh: z.number().default(0.0),
  residual_kwh: z.number().nullable().default(null),
  residual_porcentaje: z.number().nullable().default(null),
  items: z.array(ItemAtribucionSchema).default([]),
  calidad_suficiente: z.boolean().default(false),
  advertencia: z.string().nullable().default(null),
})

export const AnalisisConsumoSchema = z.object({
  dispositivo_id: z.string(),
  desde: z.string(),
  hasta: z.string(),
  cantidad_lecturas: z.number().int(),
  umbral_escalon_W: z.number().nullable().default(null),
  episodios_detectados: z.number().int().default(0),
  intervalos_escritos: z.number().int().default(0),
  atribuidos: z.number().int().default(0),
  no_atribuidos: z.number().int().default(0),
  cargas_con_firma: z.number().int().default(0),
  advertencia_cadencia: z.string().nullable().default(null),
})

export const IntervaloActividadSchema = z.object({
  id: z.number().int(),
  dispositivo_id: z.string(),
  carga_id: z.string().nullable().default(null),
  inicio_at: z.string(),
  fin_at: z.string(),
  duracion_segundos: z.number(),
  potencia_media_W: z.number().nullable().default(null),
  delta_reactiva_VAR: z.number().nullable().default(null),
  energia_kwh: z.number().nullable().default(null),
  confianza: z.number().nullable().default(null),
  origen: OrigenClasificacionCargaSchema.default('REGLA'),
  esta_atribuido: z.boolean().default(false),
  corregido_por_usuario_id: z.string().nullable().default(null),
  corregido_at: z.string().nullable().default(null),
  notas: z.string().nullable().default(null),
})

export const CorregirIntervaloSchema = z.object({
  carga_id: z.string().nullable().default(null),
  notas: z.string().nullable().optional(),
})

/**
 * Body opcional de POST /api/v1/cargas/{id}/firma/confirmar (contrato de datamaq-telemetry,
 * specs/nilm-fase3-integracion.md) (repo `datamaq-telemetry`). Valores en kW, no en W. `strict()` replica
 * `additionalProperties: false` del backend. Sin campos (o null) confirma la firma tal como la inferió el motor.
 */
export const ConfirmarFirmaRequestSchema = z
  .object({
    potencia_nominal_kw: z.number().positive().nullable().optional(),
    tolerancia_kw: z.number().positive().nullable().optional(),
  })
  .strict()
