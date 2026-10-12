import { z } from 'zod'

import { logWarn } from '@/shared/utils/logger'

const numeroNullable = z.number().nullable()

/**
 * Estados de calidad de energía del backend.
 *
 * `SIN_DATOS` es la abstención explícita: el backend no midió el valor y no emite veredicto.
 * El `.catch()` degrada cualquier estado futuro desconocido a `SIN_DATOS` en vez de tumbar el
 * parseo de toda la lectura, y deja rastro en consola para detectar la deriva de contrato.
 */
export const EstadoFactorPotenciaSchema = z
  .enum(['OPTIMO', 'ADVERTENCIA', 'PENALIZADO', 'SIN_DATOS'])
  .catch((ctx) => {
    logWarn('contrato:estado_fp_desconocido', { valor: ctx.input })
    return 'SIN_DATOS'
  })

export const EstadoTensionSchema = z
  .enum(['NORMAL', 'SUBTENSION', 'SOBRETENSION', 'SIN_DATOS'])
  .catch((ctx) => {
    logWarn('contrato:estado_tension_desconocido', { valor: ctx.input })
    return 'SIN_DATOS'
  })

export const AnaliticaCalidadEnergiaSchema = z.object({
  requiere_compensacion: z.boolean(),
  potencia_reactiva_a_compensar_kvar: numeroNullable,
  banco_sugerido_kvar: numeroNullable,
  penalizacion_estimada_ars: numeroNullable,
  desbalance_tension_porcentaje: numeroNullable,
  desbalance_corriente_porcentaje: numeroNullable,
  estado_fp: EstadoFactorPotenciaSchema,
  estado_tension: EstadoTensionSchema,
  motivo_abstencion: z.string().nullable().optional(),
  // Dimensionador de compensación (v1.9.0 / decisión 2026-09-21)
  razon_no_recomendacion: z.string().nullable().optional(),
  pendiente_30_dias: z.boolean().optional(),
  banco_comercial_sugerido_kvar: numeroNullable.optional(),
  fp_promedio: numeroNullable.optional(),
  factor_potencia: numeroNullable.optional(),
  periodo_dias: z.number().nullable().optional(),
  periodo_dias_analizado: z.number().nullable().optional(),
  dias_faltantes: z.number().nullable().optional(),
  sobrecompensacion_sostenida: z.boolean().optional(),
})

export const AnaliticaBancoCapacitoresPlantaSchema = z.object({
  planta_id: z.string(),
  periodo_dias: z.number().default(30),
  periodo_dias_analizado: z.number().default(30),
  potencia_activa_promedio_kw: numeroNullable,
  potencia_reactiva_promedio_kvar: numeroNullable,
  potencia_reactiva_max_kvar: numeroNullable,
  fp_promedio: numeroNullable,
  fp_objetivo: z.number().default(0.96),
  qc_necesaria_kvar: numeroNullable,
  banco_comercial_sugerido_kvar: numeroNullable,
  escalones_sugeridos_kvar: z.array(z.number()).default([]),
  sobrecompensacion_sostenida: z.boolean().default(false),
  razon_no_recomendacion: z.string().nullable().optional(),
  pendiente_30_dias: z.boolean().default(false),
  dias_faltantes: z.number().nullable().optional(),
  fecha_calculo: z.string(),
})

export const EstadoMetrologicoLecturaSchema = z
  .enum(['CONFIABLE', 'DEGRADADO', 'NO_CONFIABLE'])
  .catch('CONFIABLE')

export const DiagnosticoInstalacionSchema = z.object({
  estado_metrologico: EstadoMetrologicoLecturaSchema,
  fases_validas: z.array(z.string()).default(['R', 'S', 'T']),
  fases_comprometidas: z.array(z.string()).default([]),
  anomalias_detectadas: z.array(z.string()).default([]),
  potencia_estimada_simetrica_w: numeroNullable.optional(),
  factor_potencia_estimado_simetrico: numeroNullable.optional(),
  accion_correctiva_sugerida: z.string().nullable().optional(),
})

export const MedicionFaseSchema = z.object({
  voltage_V: numeroNullable,
  current_A: numeroNullable,
  net_active_power_W: numeroNullable,
  net_reactive_power_VAR: numeroNullable,
  net_apparent_power_VA: numeroNullable,
  power_factor: numeroNullable,
  phi_grados: numeroNullable.optional(),
  angulo_correccion: numeroNullable.optional(),
  thd_v_pct: numeroNullable.optional(),
  thd_i_pct: numeroNullable.optional(),
  // Lo calcula el backend; la app solo lo muestra. null/ausente = no determinado.
  thd_i_fiable: z.boolean().nullable().optional(),
  estado_ti: z.string().optional(),
  duplicado_con_fase: z.string().nullable().optional(),
  validez_metrologica: z.boolean().optional(),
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
  phi_total_grados: numeroNullable.optional(),
  desbalance_tension_porcentaje: numeroNullable.optional(),
  corriente_neutro_estimada_A: numeroNullable.optional(),
  voltage_linea_V: numeroNullable.optional(),
  tension_neutro_estimada_V: numeroNullable.optional(),
  thd_v_promedio_pct: numeroNullable.optional(),
  thd_i_total_pct: numeroNullable.optional(),
  analitica: AnaliticaCalidadEnergiaSchema.nullable().optional(),
  diagnostico_instalacion: DiagnosticoInstalacionSchema.nullable().optional(),
  nivel_tension: z.enum(['BT', 'MT']).nullable().optional(),
  tension_nominal_V: numeroNullable.optional(),
  tension_nominal_fase_V: numeroNullable.optional(),
  magnitud_tension_canonica: z.enum(['FASE', 'LINEA']).nullable().optional(),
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

export const EnergiaAgregadaSchema = z.object({
  periodo: z.string(), // 'YYYY-MM-DD' (fecha local en la zona del request)
  energia_activa_neta_kwh: numeroNullable, // null = primer periodo sin referencia
  periodos_sin_datos_previos: z.number().default(0),
})

export const TelemetriaLatestSchema = z.object({
  device_id: z.string(),
  instantanea: LecturaInstantaneaSchema.nullable(),
  energia: AcumuladoEnergiaSchema.nullable(),
  analitica: AnaliticaCalidadEnergiaSchema.nullable().optional(),
})
