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

export const RolUsuarioSchema = z.enum(['superadmin', 'admin', 'operador', 'solo_lectura'])

/**
 * Rol de `GET /auth/me`. El backend conserva compatibilidad con cuentas viejas que aún devuelven
 * roles retirados (`invitado`, `invitado_global`): un rol desconocido se devuelve como `null` y se
 * marca `rolRetirado` para que la sesión se cierre con aviso (no queda sin acceso en silencio).
 * Un rol ausente sigue siendo un error.
 */
const RolDeMeSchema = z
  .string()
  .transform((valor) => RolUsuarioSchema.safeParse(valor).data ?? null)

export const MeResponseSchema = z.preprocess(
  (val: unknown) => {
    if (val && typeof val === 'object') {
      const v = val as Record<string, unknown>
      const rolCrudo = v.rol ?? v.role
      const res: Record<string, unknown> = {
        ...v,
        usuario: v.usuario ?? v.username,
        rol: rolCrudo,
        rolRetirado: typeof rolCrudo === 'string' && !RolUsuarioSchema.safeParse(rolCrudo).success,
      }
      const orgId = v.organization_id ?? v.org
      if (orgId !== undefined) {
        res.organization_id =
          typeof orgId === 'string' && !isNaN(Number(orgId)) ? Number(orgId) : orgId
      }
      const orgNombre = v.organizacion_nombre ?? v.org_nombre ?? v.organizacion
      if (orgNombre !== undefined) {
        res.organizacion_nombre = orgNombre
      }
      return res
    }
    return val
  },
  z.object({
    usuario: z.string().min(1),
    rol: RolDeMeSchema,
    rolRetirado: z.boolean().default(false),
    totp_enabled: z.boolean().default(false),
    id: z.number().optional(),
    nombre: z.string().nullable().optional(),
    apellido: z.string().nullable().optional(),
    organization_id: z.union([z.number(), z.string()]).nullable().optional(),
    organizacion_nombre: z.string().nullable().optional(),
    plan_nombre: z.string().nullable().optional(),
    modo_free: z.boolean().optional(),
    retention_days: z.number().optional(),
    notificaciones_habilitadas: z.boolean().optional(),
    es_cooperativa: z.boolean().optional(),
  }),
)

export const Verificar2FARequestSchema = z.object({
  mfa_token: z.string().min(1),
  codigo: z.string().min(1).max(32),
  recordar_dispositivo: z.boolean().optional().default(false),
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
