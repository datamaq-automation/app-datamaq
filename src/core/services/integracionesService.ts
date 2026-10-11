import { httpClient } from '@/core/http/client'
import {
  AplicacionesConectadasResponseSchema,
  McpTokenResponseSchema,
  RevocarConexionResponseSchema,
  type AplicacionConectada,
  type McpTokenResponse,
  type RevocarConexionResponse,
} from '@/core/schemas/integraciones'
import { logDebug, logError, logInfo } from '@/shared/utils/logger'

/**
 * Obtiene el token de integración y configuración de servidor MCP para clientes locales (ej. Claude Desktop).
 */
export async function obtenerMcpToken(): Promise<McpTokenResponse> {
  try {
    logDebug('integraciones:mcp_token:obtener_iniciado')
    const { data } = await httpClient.get('/api/v1/integraciones/mcp/token')
    return McpTokenResponseSchema.parse(data)
  } catch (err) {
    logError('integraciones:mcp_token:obtener_error', {
      error: err instanceof Error ? err.message : String(err),
    })
    throw err
  }
}

/**
 * Regenera el token de integración MCP, invalidando el anterior e iniciando un nuevo periodo de vigencia.
 */
export async function regenerarMcpToken(): Promise<McpTokenResponse> {
  try {
    logInfo('integraciones:mcp_token:regenerar_iniciado')
    const { data } = await httpClient.post('/api/v1/integraciones/mcp/token/regenerar')
    return McpTokenResponseSchema.parse(data)
  } catch (err) {
    logError('integraciones:mcp_token:regenerar_error', {
      error: err instanceof Error ? err.message : String(err),
    })
    throw err
  }
}

/**
 * Lista las aplicaciones externas autorizadas vía OAuth 2.0 PKCE.
 */
export async function obtenerAplicacionesConectadas(): Promise<AplicacionConectada[]> {
  try {
    logDebug('integraciones:oauth:listar_iniciado')
    const { data } = await httpClient.get('/api/v1/oauth/aplicaciones-conectadas')
    return AplicacionesConectadasResponseSchema.parse(data)
  } catch (err) {
    logError('integraciones:oauth:listar_error', {
      error: err instanceof Error ? err.message : String(err),
    })
    throw err
  }
}

/**
 * Revoca el acceso a una aplicación conectada por su client_id.
 */
export async function revocarAplicacionConectada(
  clientId: string,
): Promise<RevocarConexionResponse> {
  try {
    logInfo('integraciones:oauth:revocar_iniciado', { clientId })
    const { data } = await httpClient.delete(
      `/api/v1/oauth/aplicaciones-conectadas/${encodeURIComponent(clientId)}`,
    )
    return RevocarConexionResponseSchema.parse(data)
  } catch (err) {
    logError('integraciones:oauth:revocar_error', {
      clientId,
      error: err instanceof Error ? err.message : String(err),
    })
    throw err
  }
}
