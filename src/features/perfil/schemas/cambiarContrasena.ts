import { z } from 'zod'

// El backend espera `password_actual` (sin ñ): ver `specs/done/cambio-contrasena-cableado-backend.md` §3.3.
export const CambiarContraseñaRequestSchema = z.object({
  password_actual: z.string().min(1, 'Contraseña actual requerida'),
})

export const CambiarContraseñaConfirmSchema = z
  .object({
    codigo: z
      .string()
      .length(4, 'Código debe tener 4 dígitos')
      .regex(/^\d{4}$/, 'Solo dígitos permitidos'),
    password_nueva: z
      .string()
      .min(8, 'Mínimo 8 caracteres')
      .regex(/[A-Z]/, 'Debe incluir mayúscula')
      .regex(/[a-z]/, 'Debe incluir minúscula')
      .regex(/\d/, 'Debe incluir número'),
    password_nueva_confirm: z.string(),
  })
  .refine((data) => data.password_nueva === data.password_nueva_confirm, {
    message: 'Las contraseñas no coinciden',
    path: ['password_nueva_confirm'],
  })

export const CambiarContraseñaResponseSchema = z.object({
  status: z.enum(['codigo_enviado', 'cambio_exitoso']),
  email_destino: z.string().optional(),
  mensaje: z.string().optional(),
})

export type CambiarContraseñaRequest = z.infer<typeof CambiarContraseñaRequestSchema>
export type CambiarContraseñaConfirm = z.infer<typeof CambiarContraseñaConfirmSchema>
export type CambiarContraseñaResponse = z.infer<typeof CambiarContraseñaResponseSchema>
