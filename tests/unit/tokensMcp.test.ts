import { describe, expect, it, vi } from 'vitest'

import { httpClient } from '@/core/http/client'
import {
  ClaudeDesktopConfigSchema,
  CrearTokenMcpRequestSchema,
  CrearTokenMcpResponseSchema,
  TokenMcpSchema,
  TokensMcpResponseSchema,
} from '@/core/schemas/integraciones'
import { crearTokenMcp, listarTokensMcp, revocarTokenMcp } from '@/core/services/tokensMcp'

describe('Tokens MCP y Schemas de Integración (#188 / Decisión 2026-11-09)', () => {
  describe('ClaudeDesktopConfigSchema — Transporte SSE Remoto Directo', () => {
    it('T1: valida configuración SSE directa oficial con cabecera Authorization', () => {
      const configSse = {
        mcpServers: {
          datamaq: {
            url: 'https://api.datamaq.com.ar/mcp',
            headers: {
              Authorization: 'Bearer dmk_live_1234567890abcdef',
            },
          },
        },
      }

      const validado = ClaudeDesktopConfigSchema.parse(configSse)
      const datamaqConfig = validado.mcpServers.datamaq
      expect(datamaqConfig).toBeDefined()
      expect(datamaqConfig).toHaveProperty('url', 'https://api.datamaq.com.ar/mcp')
      if (datamaqConfig && 'headers' in datamaqConfig) {
        expect(datamaqConfig.headers?.Authorization).toBe('Bearer dmk_live_1234567890abcdef')
      }
    })

    it('T2: preserva compatibilidad con formato stdio/command legacy', () => {
      const configStdio = {
        mcpServers: {
          datamaq_local: {
            command: 'node',
            args: ['./server.js'],
            env: { PORT: '3000' },
          },
        },
      }

      const validado = ClaudeDesktopConfigSchema.parse(configStdio)
      const localConfig = validado.mcpServers.datamaq_local
      expect(localConfig).toBeDefined()
      if (localConfig && 'command' in localConfig) {
        expect(localConfig.command).toBe('node')
      }
    })

    it('T3: rechaza configuraciones sin url ni command', () => {
      const configInvalida = {
        mcpServers: {
          datamaq: {
            invalido: true,
          },
        },
      }

      expect(() => ClaudeDesktopConfigSchema.parse(configInvalida)).toThrow()
    })
  })

  describe('Tokens PAT Schemas', () => {
    it('T4: valida token de acceso personal con prefijo y fechas', () => {
      const rawToken = {
        id: 'pat-uuid-1',
        nombre: 'Claude Desktop Oficina',
        prefijo: 'dmk_live_a1b2',
        creado_en: '2026-11-09T12:00:00Z',
        ultimo_uso_en: '2026-11-09T14:00:00Z',
        expira_en: null,
      }

      const validado = TokenMcpSchema.parse(rawToken)
      expect(validado.prefijo).toBe('dmk_live_a1b2')
      expect(validado.ultimo_uso_en).toBe('2026-11-09T14:00:00Z')
    })

    it('T5: valida lista de tokens', () => {
      const rawTokens = [
        {
          id: '1',
          nombre: 'Token 1',
          prefijo: 'dmk_live_0001',
          creado_en: '2026-11-01T00:00:00Z',
        },
      ]

      const validado = TokensMcpResponseSchema.parse(rawTokens)
      expect(validado).toHaveLength(1)
    })

    it('T6: rechaza solicitud de creación de token con nombre vacío', () => {
      expect(() => CrearTokenMcpRequestSchema.parse({ nombre: '' })).toThrow()
    })

    it('T7: valida respuesta de creación con token secreto', () => {
      const rawRespuesta = {
        id: 'pat-1',
        nombre: 'Mi Token',
        token_secreto: 'dmk_live_secret_key_123',
        prefijo: 'dmk_live_secr',
      }

      const validado = CrearTokenMcpResponseSchema.parse(rawRespuesta)
      expect(validado.token_secreto).toBe('dmk_live_secret_key_123')
    })
  })

  describe('tokensMcp service', () => {
    it('T8: listarTokensMcp invoca GET /api/v1/auth/tokens-mcp', async () => {
      const spy = vi.spyOn(httpClient, 'get').mockResolvedValueOnce({
        data: [
          {
            id: 'tok-1',
            nombre: 'Terminal Code',
            prefijo: 'dmk_live_term',
            creado_en: '2026-11-09T10:00:00Z',
          },
        ],
      })

      const resultado = await listarTokensMcp()
      expect(spy).toHaveBeenCalledWith('/api/v1/auth/tokens-mcp')
      expect(resultado).toHaveLength(1)
      expect(resultado[0]?.nombre).toBe('Terminal Code')
    })

    it('T9: crearTokenMcp invoca POST con nombre sanitizado', async () => {
      const spy = vi.spyOn(httpClient, 'post').mockResolvedValueOnce({
        data: {
          id: 'tok-2',
          nombre: 'Nuevo Token',
          token_secreto: 'dmk_live_abc123xyz',
        },
      })

      const resultado = await crearTokenMcp('Nuevo Token')
      expect(spy).toHaveBeenCalledWith('/api/v1/auth/tokens-mcp', { nombre: 'Nuevo Token' })
      expect(resultado.token_secreto).toBe('dmk_live_abc123xyz')
    })

    it('T10: revocarTokenMcp invoca DELETE /api/v1/auth/tokens-mcp/:id', async () => {
      const spy = vi.spyOn(httpClient, 'delete').mockResolvedValueOnce({
        data: {
          exito: true,
          mensaje: 'Token revocado correctamente',
        },
      })

      const resultado = await revocarTokenMcp('tok-2')
      expect(spy).toHaveBeenCalledWith('/api/v1/auth/tokens-mcp/tok-2')
      expect(resultado.exito).toBe(true)
    })
  })
})
