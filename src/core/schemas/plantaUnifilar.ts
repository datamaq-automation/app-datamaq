import { z } from 'zod'

const numeroNullable = z.number().nullable()

/**
 * Lista plana de nodos del unifilar (no hay topología jerárquica separada del lado backend: todo
 * es este mismo modelo plano con `parent_id`, confirmado por el equipo de `datamaq-telemetry`
 * el 2026-09-19). `tipo` es un vocabulario cerrado de 5 valores, validado por Pydantic en el DTO
 * y por un Enum de dominio — no hay ningún otro valor en datos de producción.
 * `nivel_tension` es un campo derivado (umbral IEC 60038: >1000 V es Media Tensión) que el
 * backend agregó al DTO en esa misma respuesta; siempre presente en el endpoint real, opcional
 * acá solo para no romper fixtures de test que no lo incluyen.
 */
export const CoordenadasNodoUnifilarSchema = z.object({
  x: z.number(),
  y: z.number(),
  ancho: z.number().nullable().optional(),
  orientacion: z.enum(['horizontal', 'vertical']).nullable().optional(),
})

export const InterruptorCabeceraSchema = z.object({
  tag: z.string(),
  tipo: z.string().nullable().optional(),
  in_a: z.number().nullable().optional(),
  icu_ka: z.number().nullable().optional(),
  estado: z.string().optional(),
})

export const MetadatosPlacaSchema = z.record(z.unknown())

export const NodoUnifilarSchema = z.object({
  id: z.string(),
  parent_id: z.string().nullable(),
  nombre: z.string(),
  tipo: z.enum(['acometida', 'transformador', 'tgbt', 'seccional', 'carga']),
  nivel_tension: z.enum(['MT', 'BT']).optional(),
  device_id: z.string().nullable(),
  es_virtual: z.boolean(),
  es_pasante: z.boolean().optional(),
  orden: z.number(),
  coordenadas: CoordenadasNodoUnifilarSchema.nullable().optional(),
  metadatos_placa: MetadatosPlacaSchema.nullable().optional(),
  interruptor_cabecera: InterruptorCabeceraSchema.nullable().optional(),
  tension_nominal_V: z.number().nullable().optional(),
  potencia_nominal_kw: numeroNullable.optional(),
  uso_significativo: z.boolean().optional(),
  categoria_uso: z.string().nullable().optional(),
  fuente_dato: z.string().nullable().optional(),
  notas_metrologicas: z.string().nullable().optional(),
  potencia_contratada_punta_kw: numeroNullable.optional(),
  potencia_contratada_fuera_punta_kw: numeroNullable.optional(),
})

export const PlantaUnifilarSchema = z.object({
  planta_id: z.string(),
  nombre_planta: z.string(),
  topologia_valida: z.boolean().optional(),
  nodos: z.array(NodoUnifilarSchema),
})

/**
 * Banco de capacitores recomendado para compensación reactiva en MT (histórico 7 días).
 */
export const BancoRecomendadoSchema = z.object({
  tipo: z.enum(['banco', 'qc']),
  potencia_kvar: z.number(),
  tension_instalacion_v: z.number(),
  justificacion: z.string(),
})

/**
 * Análisis histórico de compensación reactiva para un nodo (solo MT / Total Planta).
 * Basado en las últimas N días (por defecto 7) de telemetría agregada.
 */
export const CompensacionHistoricaSchema = z.object({
  periodo_dias: z.number(),
  fecha_calculo: z.string(),
  potencia_reactiva_promedio_kvar: numeroNullable,
  potencia_reactiva_max_kvar: numeroNullable,
  potencia_reactiva_min_kvar: numeroNullable,
  factor_potencia_promedio: numeroNullable,
  banco_recomendado: BancoRecomendadoSchema.nullable(),
  sobrecompensacion_sostenida: z.boolean().default(false),
  razon_no_recomendacion: z.string().nullable().optional(),
  pendiente_30_dias: z.boolean().optional(),
})

/**
 * Medición agregada de una fase (R, S, T) en un nodo: suma/promedio de los dispositivos aguas abajo,
 * sin duplicar submedición. La tensión es promedio; corriente y potencias son suma.
 */
export const FaseAgregadaSchema = z.object({
  voltage_V: numeroNullable,
  current_A: numeroNullable,
  net_active_power_W: numeroNullable,
  net_reactive_power_VAR: numeroNullable,
  net_apparent_power_VA: numeroNullable,
  power_factor: numeroNullable,
  desbalance_tension_pct: numeroNullable,
})

/**
 * Agregado trifásico (fases R, S, T) de un nodo.
 */
export const AgregadoPorFaseSchema = z.object({
  fase_r: FaseAgregadaSchema,
  fase_s: FaseAgregadaSchema,
  fase_t: FaseAgregadaSchema,
  // Tensiones compuestas (de línea a línea). Solo presentes cuando el nodo reporta magnitudes
  // de línea (`magnitud_tension_canonica === 'LINEA'`); ausentes en BT fase-neutro.
  tension_linea_rs_V: numeroNullable.optional(),
  tension_linea_st_V: numeroNullable.optional(),
  tension_linea_tr_V: numeroNullable.optional(),
})

/**
 * Punto de energía diaria agregada tal como viene embebido en `NodoResumenSchema`
 * (no es un endpoint separado).
 */
export const EnergiaAgregadaNodoSchema = z.object({
  periodo: z.string(),
  energia_activa_neta_kwh: numeroNullable,
  periodos_sin_datos_previos: z.number().default(0),
})

/**
 * Telemetría agregada de un nodo del unifilar (real o virtual) — suma de los dispositivos aguas
 * abajo, sin duplicar submedición. Confirmado contra el backend real
 * (`GET /api/v1/plantas/{planta_id}/unifilar/nodos/{nodo_id}/resumen`).
 *
 * OJO: los nombres de campo son `snake_case` en minúsculas (`potencia_activa_total_w`), a
 * diferencia del contrato por dispositivo (`potencia_activa_total_W`, con sufijo en mayúscula) —
 * no es un typo, es el contrato real tal como lo devuelve el backend para este endpoint.
 *
 * `factor_desplazamiento_total` NO es `factor_potencia_total`: es un cos φ recompuesto de P y Q
 * sumados (sin distorsión armónica) y no aplica a la penalización tarifaria de D-11, que sigue
 * siendo por dispositivo. No renderizar como si fuera el FP de un equipo.
 */
export const NodoResumenSchema = z.object({
  planta_id: z.string(),
  nodo_id: z.string(),
  es_virtual: z.boolean(),
  dispositivos_ids: z.array(z.string()),
  potencia_activa_total_w: numeroNullable,
  potencia_reactiva_total_var: numeroNullable,
  potencia_aparente_total_va: numeroNullable,
  factor_desplazamiento_total: numeroNullable,
  dispositivos_sin_dato: z.array(z.string()),
  energia_agregada: z.array(EnergiaAgregadaNodoSchema).optional(),
  registrado_en: z.string().nullable().optional(),
  agregado_por_fase: AgregadoPorFaseSchema.nullable().optional(),
  compensacion_historica: CompensacionHistoricaSchema.nullable().optional(),
  nivel_tension: z.enum(['BT', 'MT']).nullable().optional(),
  tension_nominal_V: numeroNullable.optional(),
  tension_nominal_fase_V: numeroNullable.optional(),
  /**
   * Magnitud canónica del nodo: `LINEA` (tensiones compuestas V_RS/V_ST/V_TR) o `FASE`
   * (fase-neutro). Ausente/null en backends anteriores: se trata como `FASE` (comportamiento
   * histórico). Es la única fuente de verdad para decidir qué tensiones mostrar.
   */
  magnitud_tension_canonica: z.enum(['LINEA', 'FASE']).nullable().optional(),
  potencia_contratada_punta_kw: numeroNullable.optional(),
  potencia_contratada_fuera_punta_kw: numeroNullable.optional(),
  potencia_adquirida_punta_en_curso_kw: numeroNullable.optional(),
  potencia_adquirida_fuera_punta_en_curso_kw: numeroNullable.optional(),
  ultima_potencia_adquirida_punta_kw: numeroNullable.optional(),
  ultima_potencia_adquirida_fuera_punta_kw: numeroNullable.optional(),
})

/**
 * Un punto de la serie histórica agregada del nodo
 * (`GET /api/v1/plantas/{planta_id}/unifilar/nodos/{nodo_id}/resumen/historico`).
 * Mismas magnitudes que `NodoResumenSchema` menos `dispositivos_ids`/`energia_agregada`, más
 * `momento` (ISO-8601) en lugar de `registrado_en` (nombre distinto al de `LecturaInstantanea`).
 */
export const NodoResumenHistoricoItemSchema = z.object({
  momento: z.string(),
  potencia_activa_total_w: numeroNullable,
  potencia_reactiva_total_var: numeroNullable,
  potencia_aparente_total_va: numeroNullable,
  factor_desplazamiento_total: numeroNullable,
  dispositivos_sin_dato: z.array(z.string()),
})
