import type { z } from 'zod'
import type {
  IntegracionesUsuarioResponseSchema,
  IntegracionUsuarioSchema,
  OAuthConsentInfoResponseSchema,
  OAuthConsentRequestSchema,
  OAuthConsentResponseSchema,
  OAuthScopeDetalleSchema,
  RevocarIntegracionResponseSchema,
} from '@/core/schemas/oauth'

export type OAuthScopeDetalle = z.infer<typeof OAuthScopeDetalleSchema>
export type OAuthConsentInfoResponse = z.infer<typeof OAuthConsentInfoResponseSchema>
export type OAuthConsentRequest = z.infer<typeof OAuthConsentRequestSchema>
export type OAuthConsentResponse = z.infer<typeof OAuthConsentResponseSchema>
export type IntegracionUsuario = z.infer<typeof IntegracionUsuarioSchema>
export type IntegracionesUsuarioResponse = z.infer<typeof IntegracionesUsuarioResponseSchema>
export type RevocarIntegracionResponse = z.infer<typeof RevocarIntegracionResponseSchema>
