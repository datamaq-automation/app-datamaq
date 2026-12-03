<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import { ALCANCE_PERMISO_MCP, textoAceptacionPorRol } from '@/core/constants/aceptacionMcp'
import { crearTokenMcp, listarTokensMcp, revocarTokenMcp } from '@/core/services/tokensMcp'
import type { TokenMcp } from '@/core/types/integraciones'
import { resolverMcpUrl } from '@/shared/config/constants'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { logError, logInfo, logWarn } from '@/shared/utils/logger'

const props = defineProps<{
  abierto: boolean
  rol?: string | null
}>()

const emit = defineEmits<{
  cerrar: []
}>()

// Pestañas activas: 'web' | 'avanzado' | 'prompts' | 'tokens'
// Pestaña 1 (Predeterminada): 'web' ("Claude en la Web (claude.ai)")
const pestañaActiva = ref<'web' | 'avanzado' | 'prompts' | 'tokens'>('web')

// Sub-pestaña en Avanzado: 'desktop' | 'cli'
const subPestañaAvanzada = ref<'desktop' | 'cli'>('desktop')

// URL oficial del conector para Claude.ai Web (OAuth 2.0 PKCE)
const urlConectorWeb = 'https://mcp.datamaq.com.ar/mcp'
const enlaceConfiguracionClaudeWeb = 'https://claude.ai/settings/integrations'

// URL de conexión SSE Directa para clientes desktop/CLI
const urlSse = computed(() => {
  const url = resolverMcpUrl()
  if (!url) return 'https://api.datamaq.com.ar/mcp'
  return url.replace(/\/+$/, '')
})

// Texto de aceptación y alcance legal según el rol
const textoAceptacion = computed(() => textoAceptacionPorRol(props.rol))

// Estado de gestión de tokens PAT
const tokens = ref<TokenMcp[]>([])
const cargandoTokens = ref(false)
const generandoToken = ref(false)
const revocandoTokenId = ref<string | null>(null)
const errorTokens = ref<string | null>(null)

const nombreNuevoToken = ref('Claude Desktop')
const tokenSecretoGenerado = ref<string | null>(null)
const tokenPersonalizado = ref('')

// Token efectivo a inyectar en los snippets
const tokenParaSnippet = computed(() => {
  if (tokenSecretoGenerado.value) return tokenSecretoGenerado.value
  if (tokenPersonalizado.value.trim()) return tokenPersonalizado.value.trim()
  return '<TOKEN_PAT>'
})

// Configuración Claude Desktop en formato JSON SSE Remoto Directo
const jsonClaudeDesktop = computed(() => {
  const config = {
    mcpServers: {
      datamaq: {
        url: urlSse.value,
        headers: {
          Authorization: `Bearer ${tokenParaSnippet.value}`,
        },
      },
    },
  }
  return JSON.stringify(config, null, 2)
})

// Comando para Claude Code CLI
const comandoClaudeCode = computed(() => {
  return `claude mcp add --transport sse datamaq ${urlSse.value} -H "Authorization: Bearer ${tokenParaSnippet.value}"`
})

// Prompts industriales sugeridos
const promptsSugeridos = [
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

// Feedbacks de copiado al portapapeles
const copiadoUrlWeb = ref(false)
const copiadoJson = ref(false)
const copiadoCli = ref(false)
const copiadoTokenSecreto = ref(false)
const idPromptCopiado = ref<string | null>(null)

async function copiarTexto(texto: string, callback: () => void): Promise<void> {
  try {
    await navigator.clipboard.writeText(texto)
    callback()
  } catch (err) {
    logError('mcp:modal:copiar_error', { error: String(err) })
  }
}

function copiarUrlConectorWeb(): void {
  void copiarTexto(urlConectorWeb, () => {
    copiadoUrlWeb.value = true
    setTimeout(() => {
      copiadoUrlWeb.value = false
    }, 2500)
  })
}

function copiarConfigJson(): void {
  void copiarTexto(jsonClaudeDesktop.value, () => {
    copiadoJson.value = true
    setTimeout(() => {
      copiadoJson.value = false
    }, 2500)
  })
}

function copiarComandoCli(): void {
  void copiarTexto(comandoClaudeCode.value, () => {
    copiadoCli.value = true
    setTimeout(() => {
      copiadoCli.value = false
    }, 2500)
  })
}

function copiarTokenSecreto(): void {
  if (!tokenSecretoGenerado.value) return
  void copiarTexto(tokenSecretoGenerado.value, () => {
    copiadoTokenSecreto.value = true
    setTimeout(() => {
      copiadoTokenSecreto.value = false
    }, 2500)
  })
}

function copiarPrompt(id: string, texto: string): void {
  void copiarTexto(texto, () => {
    idPromptCopiado.value = id
    setTimeout(() => {
      idPromptCopiado.value = null
    }, 2500)
  })
}

function descargarConfigJson(): void {
  try {
    const blob = new Blob([jsonClaudeDesktop.value], { type: 'application/json;charset=utf-8' })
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

// Carga y creación de tokens PAT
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

function formatearFecha(fechaStr: string | null | undefined): string {
  if (!fechaStr) return 'Nunca'
  try {
    const d = new Date(fechaStr)
    return d.toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch (err) {
    logWarn('mcp:modal:error_formatear_fecha', {
      error: err instanceof Error ? err.message : String(err),
    })
    return fechaStr
  }
}

watch(
  () => props.abierto,
  (abierto) => {
    if (abierto) {
      pestañaActiva.value = 'web'
      void cargarTokens()
    } else {
      errorTokens.value = null
    }
  },
  { immediate: true },
)

onMounted(() => {
  if (props.abierto) {
    void cargarTokens()
  }
})
</script>

<template>
  <div
    v-if="abierto"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-mcp-titulo"
    data-test="modal-conectar-mcp"
  >
    <div
      class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-dm-text-0/10 bg-dm-surface-0 p-6 shadow-2xl space-y-5"
    >
      <!-- Cabecera del Modal -->
      <div class="flex items-start justify-between gap-4 border-b border-dm-text-0/10 pb-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xl" aria-hidden="true">⚡</span>
            <h2 id="modal-mcp-titulo" class="text-base font-bold text-dm-text-0">
              Conectar Asistente de IA (Claude.ai / Claude Desktop / Code)
            </h2>
            <BaseBadge etiqueta="Web 1-Clic" variante="exito" data-test="badge-modal-web-1clic" />
          </div>
          <p class="text-xs text-dm-text-muted mt-1 leading-relaxed">
            Conexión segura 100% remota mediante Server-Sent Events (SSE). Consultá telemetría,
            potencia y auditoría de facturas en lenguaje natural sin instalar software auxiliar.
          </p>
        </div>
        <button
          type="button"
          data-test="btn-cerrar-modal"
          class="rounded-lg p-1 text-dm-text-muted hover:bg-dm-surface-1 hover:text-dm-text-0 cursor-pointer"
          aria-label="Cerrar modal"
          @click="emit('cerrar')"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <!-- Barra de Navegación de Pestañas -->
      <div class="flex flex-wrap border-b border-dm-text-0/10 text-xs gap-1">
        <button
          type="button"
          data-test="tab-web"
          class="border-b-2 px-3 sm:px-4 py-2 font-semibold transition cursor-pointer flex items-center gap-1.5"
          :class="
            pestañaActiva === 'web'
              ? 'border-dm-primary text-dm-primary'
              : 'border-transparent text-dm-text-muted hover:text-dm-text-0'
          "
          @click="pestañaActiva = 'web'"
        >
          <span>Claude en la Web (claude.ai)</span>
          <span class="rounded bg-dm-success/20 text-dm-success text-[10px] px-1 py-0.2 font-bold"
            >1-Clic</span
          >
        </button>

        <button
          type="button"
          data-test="tab-avanzado"
          class="border-b-2 px-3 sm:px-4 py-2 font-medium transition cursor-pointer"
          :class="
            pestañaActiva === 'avanzado'
              ? 'border-dm-primary text-dm-primary'
              : 'border-transparent text-dm-text-muted hover:text-dm-text-0'
          "
          @click="pestañaActiva = 'avanzado'"
        >
          Claude Desktop y CLI (Avanzado)
        </button>

        <button
          type="button"
          data-test="tab-prompts"
          class="border-b-2 px-3 sm:px-4 py-2 font-medium transition cursor-pointer"
          :class="
            pestañaActiva === 'prompts'
              ? 'border-dm-primary text-dm-primary'
              : 'border-transparent text-dm-text-muted hover:text-dm-text-0'
          "
          @click="pestañaActiva = 'prompts'"
        >
          Prompts Sugeridos
        </button>

        <button
          type="button"
          data-test="tab-tokens"
          class="border-b-2 px-3 sm:px-4 py-2 font-medium transition cursor-pointer"
          :class="
            pestañaActiva === 'tokens'
              ? 'border-dm-primary text-dm-primary'
              : 'border-transparent text-dm-text-muted hover:text-dm-text-0'
          "
          @click="pestañaActiva = 'tokens'"
        >
          Tokens PAT Activos ({{ tokens.length }})
        </button>
      </div>

      <!-- ============================================== -->
      <!-- PESTAÑA 1: Claude en la Web (claude.ai) - PREFERIDA -->
      <!-- ============================================== -->
      <div v-if="pestañaActiva === 'web'" class="space-y-4" data-test="contenido-tab-web">
        <!-- Banner Destacado Cero Fricción -->
        <div
          class="rounded-xl border border-dm-primary/30 bg-dm-primary/10 p-4 space-y-2"
          data-test="banner-web-cero-friccion"
        >
          <div class="flex items-center gap-2">
            <span class="text-lg" aria-hidden="true">🌐</span>
            <h3 class="text-sm font-bold text-dm-text-0">
              Conexión Directa en la Web (Sin Descargas ni Archivos)
            </h3>
          </div>
          <p class="text-xs text-dm-text-0/90 leading-relaxed font-medium">
            Conectá tu planta directamente desde tu navegador o celular sin instalar software ni
            descargar archivos.
          </p>
          <p class="text-[11px] text-dm-text-muted">
            Autenticación segura mediante OAuth 2.0 PKCE. No requiere generar ni copiar tokens
            personales (PAT).
          </p>
        </div>

        <!-- URL Oficial del Conector y Acciones 1-Clic -->
        <div class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label class="text-xs font-semibold text-dm-text-0"> URL Oficial del Conector: </label>
            <div class="flex items-center gap-2">
              <BaseButton
                variante="primario"
                tipo="button"
                class="!py-1.5 !px-3 text-xs flex items-center gap-1.5"
                data-test="btn-copiar-url-web"
                @click="copiarUrlConectorWeb"
              >
                <span>{{ copiadoUrlWeb ? '¡Copiado!' : 'Copiar URL del Conector' }}</span>
              </BaseButton>

              <a
                :href="enlaceConfiguracionClaudeWeb"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 rounded-xl border border-dm-primary/40 bg-dm-primary/15 px-3 py-1.5 text-xs font-semibold text-dm-primary hover:bg-dm-primary/25 transition cursor-pointer"
                data-test="btn-abrir-claude-web"
              >
                <span>Abrir Claude.ai e Integrar</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <code
            class="block rounded-lg bg-dm-surface-0 px-3.5 py-2 font-mono text-xs font-bold text-dm-primary break-all select-all border border-dm-text-0/10"
            data-test="url-conector-web"
          >
            {{ urlConectorWeb }}
          </code>
        </div>

        <!-- Pasos Guiados Visuales -->
        <div
          class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/20 p-4 space-y-2.5"
          data-test="pasos-guiados-web"
        >
          <h4 class="text-xs font-bold uppercase tracking-wider text-dm-text-muted">
            Pasos guiados para conectar en 1 minuto:
          </h4>
          <ol class="space-y-2 text-xs text-dm-text-0">
            <li class="flex items-start gap-2.5">
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-dm-primary text-dm-on-primary text-[11px] font-bold"
                >1</span
              >
              <span
                >En <strong>Claude.ai</strong> (o configuración de integraciones), pegá la URL
                <code
                  class="font-mono text-dm-primary bg-dm-surface-0 px-1 py-0.5 rounded border border-dm-text-0/10"
                  >{{ urlConectorWeb }}</code
                >.</span
              >
            </li>
            <li class="flex items-start gap-2.5">
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-dm-primary text-dm-on-primary text-[11px] font-bold"
                >2</span
              >
              <span>Autorizá la conexión en la ventana emergente de DataMaq con 1 solo clic.</span>
            </li>
          </ol>
        </div>
      </div>

      <!-- ============================================== -->
      <!-- PESTAÑA 2: Claude Desktop y CLI (Avanzado)     -->
      <!-- ============================================== -->
      <div v-if="pestañaActiva === 'avanzado'" class="space-y-4" data-test="contenido-tab-avanzado">
        <div
          class="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-200"
        >
          <span class="font-semibold">Modo Avanzado:</span> Para ingenieros y auditores avanzados
          que utilizan la aplicación de escritorio o terminal.
        </div>

        <!-- Sub-selector Desktop vs CLI -->
        <div class="flex gap-2">
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition"
            :class="
              subPestañaAvanzada === 'desktop'
                ? 'bg-dm-primary text-dm-on-primary'
                : 'bg-dm-surface-1 text-dm-text-muted hover:text-dm-text-0'
            "
            data-test="subtab-desktop"
            @click="subPestañaAvanzada = 'desktop'"
          >
            Claude Desktop (JSON)
          </button>
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition"
            :class="
              subPestañaAvanzada === 'cli'
                ? 'bg-dm-primary text-dm-on-primary'
                : 'bg-dm-surface-1 text-dm-text-muted hover:text-dm-text-0'
            "
            data-test="subtab-cli"
            @click="subPestañaAvanzada = 'cli'"
          >
            Claude Code CLI (Terminal)
          </button>
        </div>

        <!-- Contenido Sub-Pestaña: Claude Desktop -->
        <div
          v-if="subPestañaAvanzada === 'desktop'"
          class="space-y-3"
          data-test="contenido-desktop-avanzado"
        >
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p class="text-xs text-dm-text-muted">
              Agregá este bloque en tu archivo
              <code class="font-mono text-dm-text-0">claude_desktop_config.json</code>:
            </p>
            <div class="flex items-center gap-2">
              <BaseButton
                variante="secundario"
                tipo="button"
                class="!py-1 !px-2.5 text-xs"
                data-test="btn-descargar-json"
                @click="descargarConfigJson"
              >
                Descargar JSON
              </BaseButton>
              <BaseButton
                variante="primario"
                tipo="button"
                class="!py-1 !px-2.5 text-xs"
                data-test="btn-copiar-json"
                @click="copiarConfigJson"
              >
                {{ copiadoJson ? '¡Copiado!' : 'Copiar Configuración' }}
              </BaseButton>
            </div>
          </div>

          <pre
            class="overflow-x-auto rounded-xl border border-dm-text-0/10 bg-dm-surface-1/70 p-3.5 font-mono text-xs text-dm-text-0 leading-relaxed"
            data-test="bloque-codigo-json"
          ><code>{{ jsonClaudeDesktop }}</code></pre>

          <div class="text-[11px] text-dm-text-muted space-y-1">
            <p class="font-semibold text-dm-text-0">Ubicación del archivo de configuración:</p>
            <p>
              • <strong>macOS:</strong>
              <code>~/Library/Application Support/Claude/claude_desktop_config.json</code>
            </p>
            <p>
              • <strong>Windows:</strong> <code>%APPDATA%\Claude\claude_desktop_config.json</code>
            </p>
          </div>
        </div>

        <!-- Contenido Sub-Pestaña: Claude Code CLI -->
        <div
          v-if="subPestañaAvanzada === 'cli'"
          class="space-y-3"
          data-test="contenido-cli-avanzado"
        >
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p class="text-xs text-dm-text-muted">
              Ejecutá este comando en tu terminal para registrar el servidor MCP con transporte SSE:
            </p>
            <BaseButton
              variante="primario"
              tipo="button"
              class="!py-1 !px-2.5 text-xs shrink-0"
              data-test="btn-copiar-cli"
              @click="copiarComandoCli"
            >
              {{ copiadoCli ? '¡Copiado!' : 'Copiar Comando' }}
            </BaseButton>
          </div>

          <pre
            class="overflow-x-auto rounded-xl border border-dm-text-0/10 bg-dm-surface-1/70 p-3.5 font-mono text-xs text-dm-primary break-all leading-relaxed"
            data-test="bloque-codigo-cli"
          ><code>{{ comandoClaudeCode }}</code></pre>

          <p class="text-[11px] text-dm-text-muted">
            Transporte SSE Remoto Directo. No requiere compilar ni instalar extensiones.
          </p>
        </div>
      </div>

      <!-- ============================================== -->
      <!-- PESTAÑA 3: Prompts Sugeridos                  -->
      <!-- ============================================== -->
      <div v-if="pestañaActiva === 'prompts'" class="space-y-3" data-test="contenido-tab-prompts">
        <p class="text-xs text-dm-text-muted">
          Ejemplos probados para consultar directamente desde Claude una vez conectado:
        </p>

        <div class="space-y-2.5">
          <div
            v-for="p in promptsSugeridos"
            :key="p.id"
            class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-3 space-y-2"
            :data-test="'prompt-card-' + p.id"
          >
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-dm-text-0">{{ p.titulo }}</span>
              <button
                type="button"
                class="text-xs font-medium text-dm-primary hover:underline cursor-pointer"
                :data-test="'btn-copiar-prompt-' + p.id"
                @click="copiarPrompt(p.id, p.texto)"
              >
                {{ idPromptCopiado === p.id ? '¡Copiado!' : 'Copiar Prompt' }}
              </button>
            </div>
            <p
              class="text-xs text-dm-text-muted italic bg-dm-surface-0/60 p-2.5 rounded-lg border border-dm-text-0/5"
            >
              "{{ p.texto }}"
            </p>
          </div>
        </div>
      </div>

      <!-- ============================================== -->
      <!-- PESTAÑA 4: Tokens PAT Activos                 -->
      <!-- ============================================== -->
      <div v-if="pestañaActiva === 'tokens'" class="space-y-4" data-test="contenido-tab-tokens">
        <div class="space-y-1">
          <h3 class="text-xs font-semibold text-dm-text-0">
            Gestión de Tokens de Acceso Personal (PAT)
          </h3>
          <p class="text-[11px] text-dm-text-muted">
            Tokens de larga duración para Claude Desktop o scripts automatizados. Conectados a
            <code class="font-mono">/api/v1/auth/tokens-mcp</code>.
          </p>
        </div>

        <!-- Alerta de Token recién generado -->
        <div
          v-if="tokenSecretoGenerado"
          data-test="alerta-token-generado"
          class="rounded-xl border border-dm-success/40 bg-dm-success/10 p-3 space-y-2 text-xs"
        >
          <div class="flex items-center justify-between">
            <span class="font-semibold text-dm-success"
              >¡Token generado con éxito! Guardalo ahora:</span
            >
            <button
              type="button"
              data-test="btn-copiar-token-secreto"
              class="text-xs font-bold text-dm-primary underline cursor-pointer"
              @click="copiarTokenSecreto"
            >
              {{ copiadoTokenSecreto ? '¡Copiado!' : 'Copiar Token' }}
            </button>
          </div>
          <code class="block font-mono text-[11px] text-dm-text-0 break-all select-all">
            {{ tokenSecretoGenerado }}
          </code>
          <p class="text-[11px] text-dm-text-muted">
            Por seguridad, este secreto no volverá a mostrarse. Ya se encuentra inyectado en los
            snippets de la pestaña Avanzado.
          </p>
        </div>

        <!-- Formulario para crear nuevo token -->
        <div v-else class="flex flex-col sm:flex-row gap-2">
          <input
            v-model="nombreNuevoToken"
            type="text"
            data-test="input-nombre-token"
            placeholder="Nombre (ej. Claude Desktop Oficina)"
            class="flex-1 rounded-xl border border-dm-text-0/15 bg-dm-surface-0 px-3 py-1.5 text-xs text-dm-text-0 placeholder:text-dm-text-muted/60 outline-none focus:border-dm-primary focus:ring-1 focus:ring-dm-primary"
            @keydown.enter.prevent="manejarCrearToken"
          />
          <BaseButton
            variante="primario"
            tipo="button"
            class="!py-1.5 !px-3 text-xs shrink-0"
            :deshabilitado="generandoToken || !nombreNuevoToken.trim()"
            data-test="btn-crear-token"
            @click="manejarCrearToken"
          >
            {{ generandoToken ? 'Generando…' : 'Generar Token PAT' }}
          </BaseButton>
        </div>

        <p v-if="errorTokens" class="text-[11px] text-dm-danger" role="alert">
          {{ errorTokens }}
        </p>

        <!-- Lista de tokens existentes -->
        <div v-if="cargandoTokens" class="py-6 text-center text-xs text-dm-text-muted">
          Cargando tokens de acceso...
        </div>

        <div
          v-else-if="tokens.length === 0"
          data-test="sin-tokens"
          class="rounded-xl border border-dashed border-dm-text-0/15 p-5 text-center text-xs text-dm-text-muted"
        >
          No tenés tokens de acceso activos creados aún. Usá el formulario superior para generar
          uno.
        </div>

        <ul v-else class="divide-y divide-dm-text-0/10" data-test="lista-tokens">
          <li
            v-for="t in tokens"
            :key="t.id"
            class="flex items-center justify-between py-2.5 gap-3"
            :data-test="'item-token-' + t.id"
          >
            <div class="space-y-0.5">
              <div class="flex items-center gap-2">
                <span class="text-xs font-semibold text-dm-text-0">{{ t.nombre }}</span>
                <BaseBadge :etiqueta="t.prefijo" variante="info" />
              </div>
              <p class="text-[11px] text-dm-text-muted">
                Creado: {{ formatearFecha(t.creado_en) }} · Último uso:
                {{ formatearFecha(t.ultimo_uso_en) }}
              </p>
            </div>

            <BaseButton
              variante="secundario"
              tipo="button"
              class="!py-1 !px-2.5 text-xs text-dm-danger hover:border-dm-danger"
              :deshabilitado="revocandoTokenId === t.id"
              :data-test="'btn-revocar-token-' + t.id"
              @click="manejarRevocarToken(t.id)"
            >
              {{ revocandoTokenId === t.id ? 'Revocando…' : 'Revocar' }}
            </BaseButton>
          </li>
        </ul>
      </div>

      <!-- Pie del Modal: Términos Legales y Descargo Normativo -->
      <div class="border-t border-dm-text-0/10 pt-4 space-y-2 text-[11px] text-dm-text-muted">
        <div>
          <span class="font-semibold text-dm-text-0">Datos que recibe la IA: </span>
          <span data-test="texto-aceptacion-mcp">{{ textoAceptacion }}</span>
        </div>
        <div>
          <span class="font-semibold text-dm-text-0">Alcance de Permisos: </span>
          <span data-test="alcance-permiso-mcp">{{ ALCANCE_PERMISO_MCP }}</span>
        </div>
        <p class="text-dm-text-muted/70 italic" data-test="descargo-legal-mcp">
          Escenario técnico sugerido con fines informativos. Conexión segura exclusivamente mediante
          SSE Remoto Directo sin wrappers ni proxies intermediarios.
        </p>
      </div>
    </div>
  </div>
</template>
