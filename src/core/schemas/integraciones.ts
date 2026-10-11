import { z } from 'zod'

export const ClaudeDesktopMcpServerConfigSchema = z.object({
  command: z.string(),
  args: z.array(z.string()),
  env: z.record(z.string(), z.string()),
})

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

export type ClaudeDesktopMcpServerConfig = z.infer<typeof ClaudeDesktopMcpServerConfigSchema>
export type ClaudeDesktopConfig = z.infer<typeof ClaudeDesktopConfigSchema>
export type McpTokenResponse = z.infer<typeof McpTokenResponseSchema>
export type AplicacionConectada = z.infer<typeof AplicacionConectadaSchema>
export type AplicacionesConectadasResponse = z.infer<typeof AplicacionesConectadasResponseSchema>
export type RevocarConexionResponse = z.infer<typeof RevocarConexionResponseSchema>
