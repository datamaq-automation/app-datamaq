import { describe, expect, it } from 'vitest'
import {
  IntegracionesUsuarioResponseSchema,
  IntegracionUsuarioSchema,
  OAuthConsentInfoResponseSchema,
  OAuthConsentRequestSchema,
  OAuthConsentResponseSchema,
  OAuthScopeDetalleSchema,
  RevocarIntegracionResponseSchema,
} from '@/core/schemas/oauth'

describe('OAuth Schemas', () => {
  it('valida OAuthScopeDetalleSchema correctamente', () => {
    const data = {
      scope: 'read:telemetria',
      descripcion: 'Lectura de telemetría y analítica de planta',
    }
    const parsed = OAuthScopeDetalleSchema.parse(data)
    expect(parsed.scope).toBe('read:telemetria')
    expect(parsed.descripcion).toBe(data.descripcion)
  })

  it('valida OAuthConsentInfoResponseSchema con campos requeridos y opcionales', () => {
    const data = {
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-durax',
      planta_activa_id: 'planta-durax',
      planta_activa_nombre: 'Planta Durax',
      scopes: [
        {
          scope: 'read:telemetria',
          descripcion: 'Lectura de telemetría',
        },
        {
          scope: 'read:analitica',
          descripcion: 'Diagnóstico de capacitores',
        },
      ],
    }
    const parsed = OAuthConsentInfoResponseSchema.parse(data)
    expect(parsed.client_id).toBe('claude-ai')
    expect(parsed.client_name).toBe('Claude (Anthropic)')
    expect(parsed.scopes).toHaveLength(2)
  })

  it('valida OAuthConsentInfoResponseSchema con campos opcionales nulos', () => {
    const data = {
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: null,
      organizacion_id: null,
      planta_activa_id: null,
      planta_activa_nombre: null,
      scopes: [],
    }
    const parsed = OAuthConsentInfoResponseSchema.parse(data)
    expect(parsed.client_icon).toBeNull()
    expect(parsed.scopes).toEqual([])
  })

  it('valida OAuthConsentRequestSchema con aprobado true y false', () => {
    const aprobadoReq = {
      client_id: 'claude-ai',
      redirect_uri: 'https://claude.ai/api/mcp/oauth/callback',
      code_challenge: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
      code_challenge_method: 'S256',
      scope: 'read:telemetria',
      state: 'sec-state-123',
      aprobado: true,
    }
    expect(OAuthConsentRequestSchema.parse(aprobadoReq).aprobado).toBe(true)

    const rechazadoReq = {
      ...aprobadoReq,
      aprobado: false,
    }
    expect(OAuthConsentRequestSchema.parse(rechazadoReq).aprobado).toBe(false)
  })

  it('valida OAuthConsentResponseSchema', () => {
    const res = {
      redirect_url: 'https://claude.ai/api/mcp/oauth/callback?code=abc&state=xyz',
    }
    expect(OAuthConsentResponseSchema.parse(res).redirect_url).toBe(res.redirect_url)
  })

  it('valida IntegracionUsuarioSchema e IntegracionesUsuarioResponseSchema', () => {
    const list = [
      {
        client_id: 'claude-ai',
        client_name: 'Claude (Anthropic)',
        scope: 'read:telemetria',
        created_at: '2026-10-10T12:00:00Z',
      },
      {
        client_id: 'custom-mcp',
        client_name: 'Custom Assistant',
        scope: 'read:telemetria read:alertas',
        created_at: null,
      },
    ]
    const parsed = IntegracionesUsuarioResponseSchema.parse(list)
    expect(parsed).toHaveLength(2)
    expect(parsed[0]?.client_id).toBe('claude-ai')
    const primerItem = list[0]
    expect(primerItem).toBeDefined()
    if (primerItem) {
      expect(IntegracionUsuarioSchema.parse(primerItem).client_name).toBe('Claude (Anthropic)')
    }
  })

  it('valida RevocarIntegracionResponseSchema', () => {
    const res = {
      client_id: 'claude-ai',
      revocados: 2,
      status: 'ok',
    }
    const parsed = RevocarIntegracionResponseSchema.parse(res)
    expect(parsed.client_id).toBe('claude-ai')
    expect(parsed.revocados).toBe(2)
    expect(parsed.status).toBe('ok')
  })
})
