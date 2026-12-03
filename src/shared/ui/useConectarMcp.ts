import { computed, getCurrentInstance, onMounted, ref, watch, type Ref } from 'vue'

import { crearTokenMcp, listarTokensMcp, revocarTokenMcp } from '@/core/services/tokensMcp'
import type { TokenMcp } from '@/core/types/integraciones'
import { resolverMcpUrl } from '@/shared/config/constants'
import {
  ENLACE_CONFIGURACION_CLAUDE_WEB,
  PROMPTS_SUGERIDOS_MCP,
  URL_CONECTOR_WEB_MCP,
  construirComandoClaudeCode,
  construirJsonClaudeDesktop,
  descargarJsonClaudeDesktop,
  formatearFechaToken,
} from '@/shared/ui/mcpSnippets'
import { logError } from '@/shared/utils/logger'

export function useConectarMcp(abierto: Ref<boolean>) {
  const pestañaActiva = ref<'web' | 'avanzado' | 'prompts' | 'tokens'>('web')
  const subPestañaAvanzada = ref<'desktop' | 'cli'>('desktop')

  const urlSse = computed(() => {
    const url = resolverMcpUrl()
    return url ? url.replace(/\/+$/, '') : 'https://api.datamaq.com.ar/mcp'
  })

  const tokens = ref<TokenMcp[]>([])
  const cargandoTokens = ref(false)
  const generandoToken = ref(false)
  const revocandoTokenId = ref<string | null>(null)
  const errorTokens = ref<string | null>(null)
  const nombreNuevoToken = ref('Claude Desktop')
  const tokenSecretoGenerado = ref<string | null>(null)
  const tokenPersonalizado = ref('')

  const tokenParaSnippet = computed(() => {
    if (tokenSecretoGenerado.value) return tokenSecretoGenerado.value
    if (tokenPersonalizado.value.trim()) return tokenPersonalizado.value.trim()
    return '<TOKEN_PAT>'
  })

  const jsonClaudeDesktop = computed(() =>
    construirJsonClaudeDesktop(urlSse.value, tokenParaSnippet.value),
  )
  const comandoClaudeCode = computed(() =>
    construirComandoClaudeCode(urlSse.value, tokenParaSnippet.value),
  )

  const copiadoUrlWeb = ref(false)
  const copiadoJson = ref(false)
  const copiadoCli = ref(false)
  const copiadoTokenSecreto = ref(false)
  const idPromptCopiado = ref<string | null>(null)

  async function copiarTexto(texto: string, onOk: () => void): Promise<void> {
    try {
      await navigator.clipboard.writeText(texto)
      onOk()
    } catch (err) {
      logError('mcp:modal:copiar_error', { error: String(err) })
    }
  }

  function marcarTemporal(flag: Ref<boolean>): void {
    flag.value = true
    setTimeout(() => {
      flag.value = false
    }, 2500)
  }

  const copiarUrlConectorWeb = (): void =>
    void copiarTexto(URL_CONECTOR_WEB_MCP, () => marcarTemporal(copiadoUrlWeb))
  const copiarConfigJson = (): void =>
    void copiarTexto(jsonClaudeDesktop.value, () => marcarTemporal(copiadoJson))
  const copiarComandoCli = (): void =>
    void copiarTexto(comandoClaudeCode.value, () => marcarTemporal(copiadoCli))
  const copiarTokenSecreto = (): void => {
    if (!tokenSecretoGenerado.value) return
    void copiarTexto(tokenSecretoGenerado.value, () => marcarTemporal(copiadoTokenSecreto))
  }
  const copiarPrompt = (id: string, texto: string): void => {
    void copiarTexto(texto, () => {
      idPromptCopiado.value = id
      setTimeout(() => {
        idPromptCopiado.value = null
      }, 2500)
    })
  }
  const descargarConfigJson = (): void => descargarJsonClaudeDesktop(jsonClaudeDesktop.value)

  async function cargarTokens(): Promise<void> {
    cargandoTokens.value = true
    errorTokens.value = null
    try {
      tokens.value = await listarTokensMcp()
    } catch (err) {
      logError('mcp:modal:error_cargar_tokens', {
        error: err instanceof Error ? err.message : String(err),
      })
      tokens.value = []
    } finally {
      cargandoTokens.value = false
    }
  }

  async function manejarCrearToken(): Promise<void> {
    if (!nombreNuevoToken.value.trim() || generandoToken.value) return
    generandoToken.value = true
    errorTokens.value = null
    try {
      const res = await crearTokenMcp(nombreNuevoToken.value.trim())
      tokenSecretoGenerado.value = res.token_secreto
      nombreNuevoToken.value = ''
      await cargarTokens()
    } catch (err) {
      errorTokens.value =
        err instanceof Error ? err.message : 'No se pudo generar el token de acceso personal.'
    } finally {
      generandoToken.value = false
    }
  }

  async function manejarRevocarToken(id: string): Promise<void> {
    if (revocandoTokenId.value) return
    revocandoTokenId.value = id
    try {
      await revocarTokenMcp(id)
      tokens.value = tokens.value.filter((t) => t.id !== id)
    } catch (err) {
      errorTokens.value = err instanceof Error ? err.message : 'Error al revocar el token.'
    } finally {
      revocandoTokenId.value = null
    }
  }

  watch(
    abierto,
    (estaAbierto) => {
      if (estaAbierto) {
        pestañaActiva.value = 'web'
        void cargarTokens()
      } else {
        errorTokens.value = null
      }
    },
    { immediate: true },
  )

  if (getCurrentInstance()) {
    onMounted(() => {
      if (abierto.value) void cargarTokens()
    })
  }

  return {
    pestañaActiva,
    subPestañaAvanzada,
    urlConectorWeb: URL_CONECTOR_WEB_MCP,
    enlaceConfiguracionClaudeWeb: ENLACE_CONFIGURACION_CLAUDE_WEB,
    tokens,
    cargandoTokens,
    generandoToken,
    revocandoTokenId,
    errorTokens,
    nombreNuevoToken,
    tokenSecretoGenerado,
    jsonClaudeDesktop,
    comandoClaudeCode,
    promptsSugeridos: PROMPTS_SUGERIDOS_MCP,
    copiadoUrlWeb,
    copiadoJson,
    copiadoCli,
    copiadoTokenSecreto,
    idPromptCopiado,
    copiarUrlConectorWeb,
    copiarConfigJson,
    copiarComandoCli,
    copiarTokenSecreto,
    copiarPrompt,
    descargarConfigJson,
    manejarCrearToken,
    manejarRevocarToken,
    formatearFecha: formatearFechaToken,
  }
}
