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

  describe('OAuthConsentRequestSchema — límites del DTO del backend', () => {
    const base = {
      client_id: 'claude-ai',
      redirect_uri: 'https://claude.ai/api/mcp/oauth/callback',
      code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
      code_challenge_method: 'S256',
      scope: 'read:telemetria',
      state: 'state-xyz',
      aprobado: true,
    }

    it('acepta una solicitud dentro de todos los límites', () => {
      expect(OAuthConsentRequestSchema.safeParse(base).success).toBe(true)
    })

    it('rechaza code_challenge de menos de 43 caracteres', () => {
      const r = OAuthConsentRequestSchema.safeParse({ ...base, code_challenge: 'x'.repeat(42) })
      expect(r.success).toBe(false)
    })

    it('rechaza code_challenge de más de 128 caracteres', () => {
      const r = OAuthConsentRequestSchema.safeParse({ ...base, code_challenge: 'x'.repeat(129) })
      expect(r.success).toBe(false)
    })

    it('rechaza code_challenge_method distinto de S256', () => {
      const r = OAuthConsentRequestSchema.safeParse({ ...base, code_challenge_method: 'plain' })
      expect(r.success).toBe(false)
    })

    it('rechaza client_id vacío o de más de 128 caracteres', () => {
      expect(OAuthConsentRequestSchema.safeParse({ ...base, client_id: '' }).success).toBe(false)
      expect(
        OAuthConsentRequestSchema.safeParse({ ...base, client_id: 'x'.repeat(129) }).success,
      ).toBe(false)
    })

    it('rechaza redirect_uri de más de 512 caracteres y scope de más de 256', () => {
      const uri = 'https://claude.ai/' + 'x'.repeat(500)
      expect(OAuthConsentRequestSchema.safeParse({ ...base, redirect_uri: uri }).success).toBe(
        false,
      )
      expect(OAuthConsentRequestSchema.safeParse({ ...base, scope: 'x'.repeat(257) }).success).toBe(
        false,
      )
    })

    it('acepta state null, state extenso (>1000 caracteres) y hasta 4096 caracteres, y rechaza mayores', () => {
      expect(OAuthConsentRequestSchema.safeParse({ ...base, state: null }).success).toBe(true)
      expect(
        OAuthConsentRequestSchema.safeParse({ ...base, state: 'x'.repeat(1168) }).success,
      ).toBe(true)
      expect(
        OAuthConsentRequestSchema.safeParse({ ...base, state: 'x'.repeat(4096) }).success,
      ).toBe(true)
      expect(
        OAuthConsentRequestSchema.safeParse({ ...base, state: 'x'.repeat(4097) }).success,
      ).toBe(false)
    })
  })
})
