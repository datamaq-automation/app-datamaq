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

// Límites espejo del DTO del backend (oauth_dtos.py). Si el backend los cambia, cambiarlos acá también.
export const OAuthConsentRequestSchema = z.object({
  client_id: z.string().min(1).max(128),
  redirect_uri: z.string().min(1).max(512),
  code_challenge: z.string().min(43).max(128),
  // Retorno explícito `boolean`: sin él TS infiere un type predicate y estrecha el tipo a 'S256'.
  code_challenge_method: z.string().refine((metodo): boolean => metodo === 'S256', {
    message: 'Solo se admite code_challenge_method S256',
  }),
  scope: z.string().max(256),
  state: z.string().max(4096).nullable().optional(),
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
