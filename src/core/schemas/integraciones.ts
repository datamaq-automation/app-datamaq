import { z } from 'zod'

/** Configuración de servidor MCP vía SSE Remoto Directo (transporte oficial) */
export const ClaudeDesktopSseMcpServerSchema = z.object({
  url: z.string().min(1),
  headers: z.record(z.string(), z.string()).optional(),
})

/** Configuración de servidor MCP legacy vía stdio/command (retrocompatibilidad) */
export const ClaudeDesktopStdioMcpServerSchema = z.object({
  command: z.string(),
  args: z.array(z.string()),
  env: z.record(z.string(), z.string()),
})

/** Configuración de servidor MCP individual: SSE Remoto Directo o Stdio legacy */
export const ClaudeDesktopMcpServerConfigSchema = z.union([
  ClaudeDesktopSseMcpServerSchema,
  ClaudeDesktopStdioMcpServerSchema,
])

export const ClaudeDesktopConfigSchema = z.object({
  mcpServers: z.record(z.string(), ClaudeDesktopMcpServerConfigSchema),
})

export const McpTokenResponseSchema = z.object({
  token: z.string(),
  expira_en: z.string(),
  dias_restantes: z.number(),
  api_url: z.string(),
  organizacion_nombre: z.string(),
  config_claude_desktop: ClaudeDesktopConfigSchema,
})

export const AplicacionConectadaSchema = z.object({
  client_id: z.string(),
  nombre: z.string(),
  icono: z.string().nullable().optional(),
  conectado_en: z.string(),
  scopes: z.array(z.string()),
})

export const AplicacionesConectadasResponseSchema = z.array(AplicacionConectadaSchema)

export const RevocarConexionResponseSchema = z.object({
  exito: z.boolean(),
  mensaje: z.string(),
})

/** Token de Acceso Personal (PAT) para MCP (Decisión 2026-11-09 / Issue #188) */
export const TokenMcpSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  prefijo: z.string(),
  creado_en: z.string(),
  ultimo_uso_en: z.string().nullable().optional(),
  expira_en: z.string().nullable().optional(),
})

export const TokensMcpResponseSchema = z.array(TokenMcpSchema)

export const CrearTokenMcpRequestSchema = z.object({
  nombre: z.string().min(1, 'El nombre del conector es obligatorio').max(100),
})

export const CrearTokenMcpResponseSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  token_secreto: z.string(),
  prefijo: z.string().optional(),
})

export const RevocarTokenMcpResponseSchema = z.object({
  exito: z.boolean(),
  mensaje: z.string().optional(),
})

export type ClaudeDesktopSseMcpServer = z.infer<typeof ClaudeDesktopSseMcpServerSchema>
export type ClaudeDesktopStdioMcpServer = z.infer<typeof ClaudeDesktopStdioMcpServerSchema>
export type ClaudeDesktopMcpServerConfig = z.infer<typeof ClaudeDesktopMcpServerConfigSchema>
export type ClaudeDesktopConfig = z.infer<typeof ClaudeDesktopConfigSchema>
export type McpTokenResponse = z.infer<typeof McpTokenResponseSchema>
export type AplicacionConectada = z.infer<typeof AplicacionConectadaSchema>
export type AplicacionesConectadasResponse = z.infer<typeof AplicacionesConectadasResponseSchema>
export type RevocarConexionResponse = z.infer<typeof RevocarConexionResponseSchema>
export type TokenMcp = z.infer<typeof TokenMcpSchema>
export type TokensMcpResponse = z.infer<typeof TokensMcpResponseSchema>
export type CrearTokenMcpRequest = z.infer<typeof CrearTokenMcpRequestSchema>
export type CrearTokenMcpResponse = z.infer<typeof CrearTokenMcpResponseSchema>
export type RevocarTokenMcpResponse = z.infer<typeof RevocarTokenMcpResponseSchema>
