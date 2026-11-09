import { httpClient } from '@/core/http/client'
import {
  CrearTokenMcpRequestSchema,
  CrearTokenMcpResponseSchema,
  RevocarTokenMcpResponseSchema,
  TokensMcpResponseSchema,
} from '@/core/schemas/integraciones'
import type {
  CrearTokenMcpResponse,
  RevocarTokenMcpResponse,
  TokenMcp,
} from '@/core/types/integraciones'
import { logError, logInfo } from '@/shared/utils/logger'

/**
 * Servicio de Tokens de Acceso Personal (PAT) para MCP (Issue #188 / Decisión 2026-11-09).
 * Permite a los clientes de planta autogestionar credenciales seguras para Claude Desktop y Claude Code.
 */

/**
 * Lista los tokens MCP activos del usuario autenticado.
 */
export async function listarTokensMcp(): Promise<TokenMcp[]> {
  try {
    const { data } = await httpClient.get('/api/v1/auth/tokens-mcp')
    return TokensMcpResponseSchema.parse(data)
  } catch (error) {
    logError('mcp:tokens:listar_error', {
      error: error instanceof Error ? error.message : String(error),
    })
    throw error
  }
}

/**
 * Genera un nuevo token PAT con nombre descriptivo. Retorna el token secreto (única vez).
 */
export async function crearTokenMcp(nombre: string): Promise<CrearTokenMcpResponse> {
  try {
    const payload = CrearTokenMcpRequestSchema.parse({ nombre })
    logInfo('mcp:tokens:creando', { nombre: payload.nombre })
    const { data } = await httpClient.post('/api/v1/auth/tokens-mcp', payload)
    return CrearTokenMcpResponseSchema.parse(data)
  } catch (error) {
    logError('mcp:tokens:crear_error', {
      error: error instanceof Error ? error.message : String(error),
    })
    throw error
  }
}

/**
 * Revoca inmediatamente un token PAT por su identificador único.
 */
export async function revocarTokenMcp(id: string): Promise<RevocarTokenMcpResponse> {
  try {
    logInfo('mcp:tokens:revocando', { id })
    const { data } = await httpClient.delete(`/api/v1/auth/tokens-mcp/${encodeURIComponent(id)}`)
    return RevocarTokenMcpResponseSchema.parse(data)
  } catch (error) {
    logError('mcp:tokens:revocar_error', {
      id,
      error: error instanceof Error ? error.message : String(error),
    })
    throw error
  }
}
