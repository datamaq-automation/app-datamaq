import { describe, expect, it } from 'vitest'

import {
  PROMPTS_SUGERIDOS_MCP,
  construirComandoClaudeCode,
  construirJsonClaudeDesktop,
  formatearFechaToken,
} from '@/shared/ui/mcpSnippets'

describe('shared/ui/mcpSnippets', () => {
  it('construirJsonClaudeDesktop genera JSON SSE válido con cabecera Authorization', () => {
    const json = construirJsonClaudeDesktop('https://api.datamaq.com.ar/mcp', 'dmk_pat_123')
    const parsed = JSON.parse(json) as {
      mcpServers: { datamaq: { url: string; headers: { Authorization: string } } }
    }
    expect(parsed.mcpServers.datamaq.url).toBe('https://api.datamaq.com.ar/mcp')
    expect(parsed.mcpServers.datamaq.headers.Authorization).toBe('Bearer dmk_pat_123')
  })

  it('construirComandoClaudeCode incluye flag --transport sse y token', () => {
    const cmd = construirComandoClaudeCode('https://api.datamaq.com.ar/mcp', '<TOKEN_PAT>')
    expect(cmd).toBe(
      'claude mcp add --transport sse datamaq https://api.datamaq.com.ar/mcp -H "Authorization: Bearer <TOKEN_PAT>"',
    )
  })

  it('formatearFechaToken retorna Nunca ante valores vacíos y formatea ISO válida', () => {
    expect(formatearFechaToken(null)).toBe('Nunca')
    expect(formatearFechaToken(undefined)).toBe('Nunca')
    expect(formatearFechaToken('2026-11-08T12:00:00Z')).toMatch(/\d{2}\/\d{2}\/2026/)
  })

  it('PROMPTS_SUGERIDOS_MCP expone los 3 prompts industriales normativos', () => {
    expect(PROMPTS_SUGERIDOS_MCP.map((p) => p.id)).toEqual(['csc', 'fp', 'factura'])
  })
})
