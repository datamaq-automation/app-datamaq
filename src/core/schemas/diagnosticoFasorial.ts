import { z } from 'zod'

export const SecuenciaFasesEnum = z.enum(['DIRECTA', 'INVERSA', 'INCOMPLETA'])
export type SecuenciaFases = z.infer<typeof SecuenciaFasesEnum>

export const FaseDiagnosticoSchema = z.object({
  tension_v: z.number(),
  corriente_a: z.number(),
  potencia_activa_w: z.number(),
  potencia_reactiva_var: z.number(),
  factor_potencia: z.number(),
  angulo_fasorial_grados: z.number(),
  tc_invertido_180: z.boolean().default(false),
})
export type FaseDiagnostico = z.infer<typeof FaseDiagnosticoSchema>

export const DiagnosticoFasorialSchema = z.object({
  dispositivo_id: z.string(),
  secuencia_fases: SecuenciaFasesEnum,
  rotacion_correcta: z.boolean(),
  fases: z.object({
    R: FaseDiagnosticoSchema,
    S: FaseDiagnosticoSchema,
    T: FaseDiagnosticoSchema,
  }),
  alertas_fasoriales: z.array(z.string()).default([]),
})
export type DiagnosticoFasorial = z.infer<typeof DiagnosticoFasorialSchema>
