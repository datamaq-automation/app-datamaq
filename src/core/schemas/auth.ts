import { z } from 'zod'

export const LoginRequestSchema = z.object({
  usuario: z.string().min(1),
  contrasena: z.string().min(1),
})

export const LoginResponseSchema = z.object({
  token: z.string().min(1),
  expira_en: z.string(),
})
