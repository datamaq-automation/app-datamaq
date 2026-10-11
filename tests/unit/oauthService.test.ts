import { describe, expect, it, vi, beforeEach } from 'vitest'
import { httpClient } from '@/core/http/client'
import {
  listarIntegracionesUsuario,
  obtenerConsentInfo,
  procesarConsentimiento,
  revocarIntegracionUsuario,
} from '@/core/services/oauth'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('OAuth Service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('obtenerConsentInfo envía parámetros correctos y devuelve contrato validado', async () => {
    const mockData = {
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-1',
      planta_activa_id: 'p-1',
      planta_activa_nombre: 'Planta 1',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetria' }],
    }
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: mockData })

    const res = await obtenerConsentInfo('claude-ai', 'read:telemetria')
    expect(httpClient.get).toHaveBeenCalledWith('/api/v1/oauth/consent-info', {
      params: { client_id: 'claude-ai', scope: 'read:telemetria' },
    })
    expect(res).toEqual(mockData)
  })

  it('procesarConsentimiento envía payload y devuelve redirect_url', async () => {
    const mockData = {
      redirect_url: 'https://claude.ai/api/mcp/oauth/callback?code=abc&state=xyz',
    }
    vi.mocked(httpClient.post).mockResolvedValueOnce({ data: mockData })

    const payload = {
      client_id: 'claude-ai',
      redirect_uri: 'https://claude.ai/api/mcp/oauth/callback',
      code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
      code_challenge_method: 'S256',
      scope: 'read:telemetria',
      state: 'xyz',
      aprobado: true,
    }

    const res = await procesarConsentimiento(payload)
    expect(httpClient.post).toHaveBeenCalledWith('/api/v1/oauth/consent', payload)
    expect(res.redirect_url).toBe(mockData.redirect_url)
  })

  it('procesarConsentimiento admite y valida state extenso (>1000 caracteres como Google MCP)', async () => {
    const stateExtenso = 'g'.repeat(1168)
    const mockData = {
      redirect_url: `https://oauth.google.com/callback?code=abc&state=${stateExtenso}`,
    }
    vi.mocked(httpClient.post).mockResolvedValueOnce({ data: mockData })

    const payload = {
      client_id: 'google-mcp',
      redirect_uri: 'https://oauth.google.com/callback',
      code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
      code_challenge_method: 'S256',
      scope: 'read:telemetria',
      state: stateExtenso,
      aprobado: true,
    }

    const res = await procesarConsentimiento(payload)
    expect(httpClient.post).toHaveBeenCalledWith('/api/v1/oauth/consent', payload)
    expect(res.redirect_url).toBe(mockData.redirect_url)
  })

  it('listarIntegracionesUsuario consulta /api/v1/usuarios/integraciones', async () => {
    const mockData = [
      {
        client_id: 'claude-ai',
        client_name: 'Claude (Anthropic)',
        scope: 'read:telemetria',
        created_at: '2026-10-10T12:00:00Z',
      },
    ]
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: mockData })

    const res = await listarIntegracionesUsuario()
    expect(httpClient.get).toHaveBeenCalledWith('/api/v1/usuarios/integraciones')
    expect(res).toEqual(mockData)
  })

  it('revocarIntegracionUsuario envía DELETE y valida respuesta', async () => {
    const mockData = {
      client_id: 'claude-ai',
      revocados: 1,
      status: 'ok',
    }
    vi.mocked(httpClient.delete).mockResolvedValueOnce({ data: mockData })

    const res = await revocarIntegracionUsuario('claude-ai')
    expect(httpClient.delete).toHaveBeenCalledWith('/api/v1/usuarios/integraciones/claude-ai')
    expect(res).toEqual(mockData)
  })
})
