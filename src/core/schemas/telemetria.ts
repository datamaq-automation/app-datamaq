import { z } from 'zod'

const numeroNullable = z.number().nullable()

export const EstadoFactorPotenciaSchema = z.enum(['OPTIMO', 'ADVERTENCIA', 'PENALIZADO'])
export const EstadoTensionSchema = z.enum(['NORMAL', 'SUBTENSION', 'SOBRETENSION'])

export const AnaliticaCalidadEnergiaSchema = z.object({
  requiere_compensacion: z.boolean(),
  potencia_reactiva_a_compensar_kvar: numeroNullable,
  banco_sugerido_kvar: numeroNullable,
  penalizacion_estimada_ars: numeroNullable,
  desbalance_tension_porcentaje: numeroNullable,
  desbalance_corriente_porcentaje: numeroNullable,
  estado_fp: EstadoFactorPotenciaSchema,
  estado_tension: EstadoTensionSchema,
})

export const MedicionFaseSchema = z.object({
  voltage_V: numeroNullable,
  current_A: numeroNullable,
  net_active_power_W: numeroNullable,
  net_reactive_power_VAR: numeroNullable,
  net_apparent_power_VA: numeroNullable,
  power_factor: numeroNullable,
  thd_v_pct: numeroNullable.optional(),
  thd_i_pct: numeroNullable.optional(),
})

export const LecturaInstantaneaSchema = z.object({
  id: z.number().nullable().optional(),
  dispositivo_id: z.string(),
  registrado_en: z.string(),
  fase_r: MedicionFaseSchema,
  fase_s: MedicionFaseSchema,
  fase_t: MedicionFaseSchema,
  potencia_activa_total_W: numeroNullable,
  potencia_reactiva_total_VAR: numeroNullable,
  potencia_aparente_total_VA: numeroNullable,
  factor_potencia_total: numeroNullable,
  desbalance_tension_porcentaje: numeroNullable.optional(),
  corriente_neutro_estimada_A: numeroNullable.optional(),
  voltage_linea_V: numeroNullable.optional(),
  tension_neutro_estimada_V: numeroNullable.optional(),
  thd_v_promedio_pct: numeroNullable.optional(),
  thd_i_total_pct: numeroNullable.optional(),
  analitica: AnaliticaCalidadEnergiaSchema.nullable().optional(),
})

export const AcumuladoEnergiaSchema = z.object({
  id: z.number().nullable().optional(),
  dispositivo_id: z.string(),
  registrado_en: z.string(),
  net_active_energy_kwh: numeroNullable,
  net_reactive_energy_kvarh: numeroNullable,
  imported_active_energy_kwh: numeroNullable,
  exported_active_energy_kwh: numeroNullable,
  imported_reactive_energy_kvarh: numeroNullable,
  exported_reactive_energy_kvarh: numeroNullable,
})

export const TelemetriaLatestSchema = z.object({
  device_id: z.string(),
  instantanea: LecturaInstantaneaSchema.nullable(),
  energia: AcumuladoEnergiaSchema.nullable(),
  analitica: AnaliticaCalidadEnergiaSchema.nullable().optional(),
})
