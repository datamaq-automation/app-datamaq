import { describe, expect, it, vi, beforeEach } from 'vitest'
import { httpClient } from '@/core/http/client'
import {
  McpTokenResponseSchema,
  AplicacionConectadaSchema,
  AplicacionesConectadasResponseSchema,
  RevocarConexionResponseSchema,
} from '@/core/schemas/integraciones'
import {
  obtenerMcpToken,
  regenerarMcpToken,
  obtenerAplicacionesConectadas,
  revocarAplicacionConectada,
} from '@/core/services/integracionesService'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('Integraciones Schemas & Service', () => {
  const mockMcpToken = {
    token: 'dmq_live_eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example_payload',
    expira_en: '2027-10-10T23:59:59Z',
    dias_restantes: 365,
    api_url: 'https://api.datamaq.com.ar',
    organizacion_nombre: 'Planta Durax',
    config_claude_desktop: {
      mcpServers: {
        datamaq: {
          command: 'python',
          args: ['-m', 'tools.mcp.server'],
          env: {
            DATAMAQ_API_URL: 'https://api.datamaq.com.ar',
            DATAMAQ_AUTH_TOKEN: 'dmq_live_eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example_payload',
          },
        },
      },
    },
  }

  const mockAplicaciones = [
    {
      client_id: 'claude-ai',
      nombre: 'Claude (Anthropic)',
      icono: 'anthropic',
      conectado_en: '2026-10-10T20:28:00Z',
      scopes: ['read:telemetria', 'read:analitica'],
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Schemas Zod', () => {
    it('valida McpTokenResponseSchema exitosamente', () => {
      const parsed = McpTokenResponseSchema.parse(mockMcpToken)
      expect(parsed.token).toBe(mockMcpToken.token)
      expect(parsed.dias_restantes).toBe(365)
      expect(parsed.config_claude_desktop.mcpServers['datamaq']?.command).toBe('python')
    })

    it('falla McpTokenResponseSchema con payload incompleto', () => {
      expect(() =>
        McpTokenResponseSchema.parse({
          token: 'dmq_live_test',
          // faltan campos obligatorios
        }),
      ).toThrow()
    })

    it('valida AplicacionConectadaSchema y colecciones', () => {
      const app = AplicacionConectadaSchema.parse(mockAplicaciones[0])
      expect(app.client_id).toBe('claude-ai')
      expect(app.scopes).toContain('read:telemetria')

      const lista = AplicacionesConectadasResponseSchema.parse(mockAplicaciones)
      expect(lista).toHaveLength(1)
    })

    it('valida RevocarConexionResponseSchema', () => {
      const res = RevocarConexionResponseSchema.parse({
        exito: true,
        mensaje: 'Conexión revocada exitosamente',
      })
      expect(res.exito).toBe(true)
    })
  })

  describe('integracionesService HTTP', () => {
    it('obtenerMcpToken realiza GET a /api/v1/integraciones/mcp/token', async () => {
      vi.mocked(httpClient.get).mockResolvedValueOnce({ data: mockMcpToken })

      const res = await obtenerMcpToken()
      expect(httpClient.get).toHaveBeenCalledWith('/api/v1/integraciones/mcp/token')
      expect(res.token).toBe(mockMcpToken.token)
      expect(res.organizacion_nombre).toBe('Planta Durax')
    })

    it('regenerarMcpToken realiza POST a /api/v1/integraciones/mcp/token/regenerar', async () => {
      const nuevoToken = { ...mockMcpToken, token: 'dmq_live_nuevo_token_999' }
      vi.mocked(httpClient.post).mockResolvedValueOnce({ data: nuevoToken })

      const res = await regenerarMcpToken()
      expect(httpClient.post).toHaveBeenCalledWith('/api/v1/integraciones/mcp/token/regenerar')
      expect(res.token).toBe('dmq_live_nuevo_token_999')
    })

    it('obtenerAplicacionesConectadas realiza GET a /api/v1/oauth/aplicaciones-conectadas', async () => {
      vi.mocked(httpClient.get).mockResolvedValueOnce({ data: mockAplicaciones })

      const res = await obtenerAplicacionesConectadas()
      expect(httpClient.get).toHaveBeenCalledWith('/api/v1/oauth/aplicaciones-conectadas')
      expect(res).toHaveLength(1)
      expect(res[0]?.client_id).toBe('claude-ai')
    })

    it('revocarAplicacionConectada realiza DELETE a /api/v1/oauth/aplicaciones-conectadas/{id}', async () => {
      const respuesta = { exito: true, mensaje: 'Conexión revocada exitosamente' }
      vi.mocked(httpClient.delete).mockResolvedValueOnce({ data: respuesta })

      const res = await revocarAplicacionConectada('claude-ai')
      expect(httpClient.delete).toHaveBeenCalledWith(
        '/api/v1/oauth/aplicaciones-conectadas/claude-ai',
      )
      expect(res.exito).toBe(true)
    })
  })
})
