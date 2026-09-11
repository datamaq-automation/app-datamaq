import { z } from 'zod'

export const SecuenciaFasesEnum = z.enum(['DIRECTA', 'INVERSA', 'INCOMPLETA'])
export type SecuenciaFases = z.infer<typeof SecuenciaFasesEnum>

export const FaseDiagnosticoSchema = z.object({
  tension_v: z.number().nullable().optional().default(0),
  corriente_a: z.number().nullable().optional().default(0),
  potencia_activa_w: z.number().nullable().optional().default(0),
  potencia_reactiva_var: z.number().nullable().optional().default(0),
  factor_potencia: z.number().nullable().optional().default(1),
  angulo_fasorial_grados: z.number().nullable().optional().default(0),
  tc_invertido_180: z.boolean().nullable().optional().default(false),
})
export type FaseDiagnostico = z.infer<typeof FaseDiagnosticoSchema>

export const DiagnosticoFasorialSchema = z.object({
  dispositivo_id: z.string(),
  secuencia_fases: z.preprocess(
    (v) => (typeof v === 'string' ? v.toUpperCase() : v),
    SecuenciaFasesEnum,
  ),
  rotacion_correcta: z.boolean().nullable().optional().default(false),
  fases: z.object({
    R: FaseDiagnosticoSchema.optional().default({}),
    S: FaseDiagnosticoSchema.optional().default({}),
    T: FaseDiagnosticoSchema.optional().default({}),
  }),
  alertas_fasoriales: z.array(z.string()).nullable().optional().default([]),
})
export type DiagnosticoFasorial = z.infer<typeof DiagnosticoFasorialSchema>
