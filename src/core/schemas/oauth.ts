import { z } from 'zod'

export const OAuthScopeDetalleSchema = z.object({
  scope: z.string(),
  descripcion: z.string(),
})

export const OAuthConsentInfoResponseSchema = z.object({
  client_id: z.string(),
  client_name: z.string(),
  client_icon: z.string().nullable().optional(),
  organizacion_id: z.string().nullable().optional(),
  planta_activa_id: z.string().nullable().optional(),
  planta_activa_nombre: z.string().nullable().optional(),
  scopes: z.array(OAuthScopeDetalleSchema),
})

export const OAuthConsentRequestSchema = z.object({
  client_id: z.string(),
  redirect_uri: z.string(),
  code_challenge: z.string(),
  code_challenge_method: z.string(),
  scope: z.string(),
  state: z.string().nullable().optional(),
  aprobado: z.boolean(),
})

export const OAuthConsentResponseSchema = z.object({
  redirect_url: z.string(),
})

export const IntegracionUsuarioSchema = z.object({
  client_id: z.string(),
  client_name: z.string(),
  scope: z.string(),
  created_at: z.string().nullable().optional(),
})

export const IntegracionesUsuarioResponseSchema = z.array(IntegracionUsuarioSchema)

export const RevocarIntegracionResponseSchema = z.object({
  client_id: z.string(),
  revocados: z.number().optional(),
  status: z.string(),
})
