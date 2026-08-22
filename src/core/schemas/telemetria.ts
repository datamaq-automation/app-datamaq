import { z } from 'zod'

const numeroNullable = z.number().nullable()

export const MedicionFaseSchema = z.object({
  voltage_V: numeroNullable,
  current_A: numeroNullable,
  net_active_power_W: numeroNullable,
  net_reactive_power_VAR: numeroNullable,
  net_apparent_power_VA: numeroNullable,
  power_factor: numeroNullable,
})

export const LecturaInstantaneaSchema = z.object({
  id: z.number().nullable(),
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
})

export const AcumuladoEnergiaSchema = z.object({
  id: z.number().nullable(),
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
})
