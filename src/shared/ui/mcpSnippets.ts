import { logError, logInfo, logWarn } from '@/shared/utils/logger'

export interface PromptSugeridoMcp {
  id: string
  titulo: string
  texto: string
  categoria: string
}

export const URL_CONECTOR_WEB_MCP = 'https://mcp.datamaq.com.ar/mcp'
export const ENLACE_CONFIGURACION_CLAUDE_WEB = 'https://claude.ai/settings/integrations'

export const PROMPTS_SUGERIDOS_MCP: readonly PromptSugeridoMcp[] = [
  {
    id: 'csc',
    titulo: 'Optimización de Capacidad Convenida (Res. ENRE 303/2025)',
    texto:
      '¿Cuál es la potencia máxima demandada en Planta Beta este mes y qué capacidad convenida me conviene contratar según la Res. ENRE 303/2025?',
    categoria: 'Tarifas y Potencia',
  },
  {
    id: 'fp',
    titulo: 'Semáforo de Factor de Potencia (Res. ENRE 628/2024)',
    texto:
      '¿Tenemos penalizaciones por bajo factor de potencia según la Res. ENRE 628/2024 y qué compensación reactiva se requiere?',
    categoria: 'Calidad de Energía',
  },
  {
    id: 'factura',
    titulo: 'Auditoría y Balance Contable de Facturas',
    texto:
      'Auditá la última factura de Edelap y decime si el balance contable cuadra contra los cargos de potencia y energía.',
    categoria: 'Auditoría Contable',
  },
]

export function construirJsonClaudeDesktop(urlSse: string, token: string): string {
  return JSON.stringify(
    {
      mcpServers: {
        datamaq: {
          url: urlSse,
          headers: { Authorization: `Bearer ${token}` },
        },
      },
    },
    null,
    2,
  )
}

export function construirComandoClaudeCode(urlSse: string, token: string): string {
  return `claude mcp add --transport sse datamaq ${urlSse} -H "Authorization: Bearer ${token}"`
}

export function formatearFechaToken(fechaStr: string | null | undefined): string {
  if (!fechaStr) return 'Nunca'
  try {
    const d = new Date(fechaStr)
    return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  } catch (err) {
    logWarn('mcp:modal:error_formatear_fecha', {
      error: err instanceof Error ? err.message : String(err),
    })
    return fechaStr
  }
}

export function descargarJsonClaudeDesktop(contenidoJson: string): void {
  try {
    const blob = new Blob([contenidoJson], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'claude_desktop_config.json'
    a.click()
    URL.revokeObjectURL(url)
    logInfo('mcp:modal:descargar_config')
  } catch (err) {
    logError('mcp:modal:descargar_error', { error: String(err) })
  }
}
