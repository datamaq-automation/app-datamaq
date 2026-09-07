import { z } from 'zod'

export const LoginRequestSchema = z.object({
  usuario: z.string().min(1),
  contrasena: z.string().min(1),
})

export const LoginResponseSchema = z.object({
  token: z.string().nullable().optional(),
  access_token: z.string().nullable().optional(),
  expira_en: z
    .string()
    .refine((valor) => !Number.isNaN(Date.parse(valor)), {
      message: 'expira_en debe ser una fecha ISO parseable',
    })
    .optional(),
  require_2fa: z.boolean().optional(),
  requiere_2fa: z.boolean().optional(),
  mfa_token: z.string().nullable().optional(),
  pre_auth_token: z.string().nullable().optional(),
})

export const RolUsuarioSchema = z.enum(['superadmin', 'admin', 'operador', 'invitado'])

export const MeResponseSchema = z.preprocess(
  (val: unknown) => {
    if (val && typeof val === 'object') {
      const v = val as Record<string, unknown>
      return {
        ...v,
        usuario: v.usuario ?? v.username,
        rol: v.rol ?? v.role,
      }
    }
    return val
  },
  z.object({
    usuario: z.string().min(1),
    rol: RolUsuarioSchema,
    totp_enabled: z.boolean().default(false),
    id: z.number().optional(),
    nombre: z.string().nullable().optional(),
    apellido: z.string().nullable().optional(),
    organization_id: z.number().nullable().optional(),
  }),
)

export const Verificar2FARequestSchema = z.object({
  mfa_token: z.string().min(1),
  codigo: z.string().min(1).max(32),
})

export const Setup2FAResponseSchema = z.object({
  secret: z.string().min(1),
  uri: z.string().min(1),
  qr_svg: z.string().min(1),
  backup_codes: z.array(z.string()),
})

export const Activar2FARequestSchema = z.object({
  secret: z.string().min(1),
  codigo: z.string().min(1).max(32),
  backup_codes: z.array(z.string()),
})

export const Desactivar2FARequestSchema = z.object({
  contrasena: z.string().min(1),
  codigo: z.string().min(1).max(32),
})

export const Operacion2FAResponseSchema = z.object({
  exito: z.boolean().default(true),
  mensaje: z.string().default('Operación exitosa'),
})

export const SolicitarRecuperacionRequestSchema = z.object({
  usuario: z.string().min(1),
})

export const RestablecerContrasenaRequestSchema = z.object({
  token: z.string().min(1),
  nueva_contrasena: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
})
