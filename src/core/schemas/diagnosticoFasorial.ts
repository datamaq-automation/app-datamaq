import { z } from 'zod'

export const SecuenciaFasesEnum = z.enum(['DIRECTA', 'INVERSA', 'INCOMPLETA', 'NO_DETERMINADA'])
export type SecuenciaFases = z.infer<typeof SecuenciaFasesEnum>

export const FaseDiagnosticoSchema = z.object({
  tension_v: z.number().nullable().default(null),
  corriente_a: z.number().nullable().default(null),
  potencia_activa_w: z.number().nullable().default(null),
  potencia_reactiva_var: z.number().nullable().default(null),
  factor_potencia: z.number().nullable().default(null),
  angulo_fasorial_grados: z.number().nullable().default(null),
  tc_invertido_180: z.boolean().nullable().optional().default(false),
  // Sin dato nunca equivale a CORRECTO.
  estado_ti: z.preprocess((v) => v ?? 'SIN_DATOS', z.string().nullable()),
})
export type FaseDiagnostico = z.infer<typeof FaseDiagnosticoSchema>

export const DiagnosticoFasorialSchema = z.object({
  dispositivo_id: z.preprocess(
    (v) => (typeof v === 'string' ? v : String(v ?? '')),
    z.string().default(''),
  ),
  secuencia_fases: z.preprocess((v) => {
    if (typeof v === 'string') {
      const u = v.toUpperCase()
      if ((SecuenciaFasesEnum.options as string[]).includes(u)) return u
    }
    return 'NO_DETERMINADA'
  }, SecuenciaFasesEnum),
  // null = no determinado (no es false); true = sin indicios, no verificado (telemetry#531).
  rotacion_correcta: z.boolean().nullable().default(null),
  fases: z.preprocess(
    (v) => {
      if (!v || typeof v !== 'object') return {}
      const obj = v as Record<string, unknown>
      return {
        R: obj.R ?? obj.r ?? {},
        S: obj.S ?? obj.s ?? {},
        T: obj.T ?? obj.t ?? {},
      }
    },
    z.object({
      R: FaseDiagnosticoSchema.optional().default({}),
      S: FaseDiagnosticoSchema.optional().default({}),
      T: FaseDiagnosticoSchema.optional().default({}),
    }),
  ),
  alertas_fasoriales: z.array(z.string()).nullable().optional().default([]),
})
export type DiagnosticoFasorial = z.infer<typeof DiagnosticoFasorialSchema>
