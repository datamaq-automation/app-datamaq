<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import {
  obtenerAplicacionesConectadas,
  obtenerMcpToken,
  regenerarMcpToken,
  revocarAplicacionConectada,
} from '@/core/services/integracionesService'
import type { AplicacionConectada, McpTokenResponse } from '@/core/types/integraciones'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { logError, logInfo } from '@/shared/utils/logger'

const mcpData = ref<McpTokenResponse | null>(null)
const aplicaciones = ref<AplicacionConectada[]>([])

const cargando = ref(true)
const error = ref<string | null>(null)

const mostrarToken = ref(false)
const modalRegenerarAbierto = ref(false)
const regenerando = ref(false)
const revocandoId = ref<string | null>(null)

const acordeonClaudeAbierto = ref(false)
const toastFeedback = ref<string | null>(null)
let toastTimeout: ReturnType<typeof setTimeout> | null = null

function mostrarToast(mensaje: string): void {
  if (toastTimeout) clearTimeout(toastTimeout)
  toastFeedback.value = mensaje
  toastTimeout = setTimeout(() => {
    toastFeedback.value = null
    toastTimeout = null
  }, 3500)
}

const tokenEnmascarado = computed(() => {
  if (!mcpData.value) return ''
  const t = mcpData.value.token
  if (mostrarToken.value) return t
  if (t.startsWith('dmq_live_')) {
    return 'dmq_live_••••••••'
  }
  return '••••••••••••••••'
})

const tokenActivo = computed(() => {
  if (!mcpData.value) return false
  return mcpData.value.dias_restantes > 0
})

const configClaudeJson = computed(() => {
  if (!mcpData.value?.config_claude_desktop) return ''
  return JSON.stringify(mcpData.value.config_claude_desktop, null, 2)
})

async function cargarDatos(): Promise<void> {
  cargando.value = true
  error.value = null
  try {
    const [mcp, apps] = await Promise.all([obtenerMcpToken(), obtenerAplicacionesConectadas()])
    mcpData.value = mcp
    aplicaciones.value = apps
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : 'No se pudieron cargar los datos de integración y servidor MCP.'
    error.value = msg
    logError('perfil:integraciones:cargar_error', { error: msg })
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  void cargarDatos()
})

async function copiarAlPortapapeles(texto: string, mensajeExito: string): Promise<void> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto)
    }
    mostrarToast(mensajeExito)
  } catch (err) {
    logError('perfil:integraciones:copiar_error', {
      error: err instanceof Error ? err.message : String(err),
    })
    mostrarToast('No se pudo copiar al portapapeles.')
  }
}

function toggleMostrarToken(): void {
  mostrarToken.value = !mostrarToken.value
}

function abrirModalRegenerar(): void {
  modalRegenerarAbierto.value = true
}

function cerrarModalRegenerar(): void {
  modalRegenerarAbierto.value = false
}

async function confirmarRegenerarToken(): Promise<void> {
  regenerando.value = true
  try {
    logInfo('perfil:integraciones:confirmar_regeneracion')
    const nuevaData = await regenerarMcpToken()
    mcpData.value = nuevaData
    cerrarModalRegenerar()
    mostrarToast('¡Token MCP regenerado exitosamente!')
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error al regenerar el token MCP.'
    logError('perfil:integraciones:error_regenerar', { error: msg })
    mostrarToast(msg)
  } finally {
    regenerando.value = false
  }
}

async function revocarApp(clientId: string): Promise<void> {
  if (revocandoId.value) return
  revocandoId.value = clientId
  try {
    logInfo('perfil:integraciones:revocar_app', { clientId })
    const res = await revocarAplicacionConectada(clientId)
    aplicaciones.value = aplicaciones.value.filter((a) => a.client_id !== clientId)
    mostrarToast(res.mensaje || 'Conexión revocada exitosamente')
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error al revocar la conexión.'
    logError('perfil:integraciones:error_revocar', { clientId, error: msg })
    mostrarToast(msg)
  } finally {
    revocandoId.value = null
  }
}

function formatearFecha(fechaStr: string | null | undefined): string {
  if (!fechaStr) return 'Fecha no registrada'
  try {
    const d = new Date(fechaStr)
    return d.toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch {
    return fechaStr
  }
}
</script>

<template>
  <BaseCard
    titulo="Aplicaciones Conectadas / Integraciones y Servidor MCP"
    data-test="card-integraciones"
  >
    <!-- Notificación / Toast flotante de feedback -->
    <Transition name="toast-fade">
      <div
        v-if="toastFeedback"
        data-test="toast-feedback"
        role="status"
        aria-live="polite"
        class="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-dm-primary/40 bg-dm-surface-1 px-4 py-3 text-xs font-medium text-dm-text-0 shadow-2xl backdrop-blur"
      >
        <span class="inline-block h-2 w-2 rounded-full bg-dm-success" />
        <span>{{ toastFeedback }}</span>
      </div>
    </Transition>

    <div class="space-y-6">
      <p class="text-xs text-dm-text-muted">
        Gestiona tus credenciales de integración para conectar asistentes de inteligencia artificial
        como Claude Desktop y autorizar herramientas de consulta externa mediante el protocolo Model
        Context Protocol (MCP) y OAuth 2.0 PKCE.
      </p>

      <!-- Mensaje de error con reintento -->
      <div
        v-if="error"
        role="alert"
        class="flex items-center justify-between rounded-xl border border-dm-danger/30 bg-dm-danger/10 p-3 text-xs text-dm-danger"
      >
        <span>{{ error }}</span>
        <button
          type="button"
          class="underline font-semibold cursor-pointer hover:brightness-110 ml-2 shrink-0"
          @click="cargarDatos"
        >
          Reintentar
        </button>
      </div>

      <!-- Estado cargando -->
      <div
        v-if="cargando"
        class="flex items-center justify-center py-8 text-xs text-dm-text-muted"
        role="status"
      >
        <span
          class="h-4 w-4 animate-spin rounded-full border-2 border-dm-primary border-t-transparent mr-2"
        />
        Cargando configuración de integraciones...
      </div>

      <div v-else class="space-y-6">
        <!-- SECCIÓN 1: Token de Conexión MCP -->
        <section
          v-if="mcpData"
          data-test="seccion-mcp-token"
          class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/50 p-4 space-y-3"
        >
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-semibold text-dm-text-0">Token de Conexión MCP</h3>
              <p class="text-xs text-dm-text-muted">
                Credencial personal para conectar clientes MCP locales de forma autenticada.
              </p>
            </div>
            <div>
              <BaseBadge
                v-if="tokenActivo"
                :etiqueta="`Activo (${mcpData.dias_restantes} días restantes)`"
                variante="exito"
              />
              <BaseBadge v-else etiqueta="Expirado" variante="peligro" />
            </div>
          </div>

          <!-- Visualización y acciones del Token -->
          <div
            class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl border border-dm-border-0 bg-dm-bg-0/60 p-2.5"
          >
            <div
              class="flex-1 overflow-hidden text-ellipsis font-mono text-xs text-dm-text-0 px-2 py-1 select-all"
              data-test="token-display"
            >
              {{ tokenEnmascarado }}
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <BaseButton
                tipo="button"
                variante="secundario"
                class="!px-3 !py-1.5 text-xs"
                data-test="btn-toggle-token"
                :aria-label="mostrarToken ? 'Ocultar token' : 'Revelar token'"
                @click="toggleMostrarToken"
              >
                {{ mostrarToken ? 'Ocultar' : 'Revelar' }}
              </BaseButton>

              <BaseButton
                tipo="button"
                variante="secundario"
                class="!px-3 !py-1.5 text-xs"
                data-test="btn-copiar-token"
                @click="copiarAlPortapapeles(mcpData.token, '¡Token copiado al portapapeles!')"
              >
                Copiar Token
              </BaseButton>

              <BaseButton
                tipo="button"
                variante="secundario"
                class="!px-3 !py-1.5 text-xs text-dm-danger hover:border-dm-danger"
                data-test="btn-regenerar-token"
                @click="abrirModalRegenerar"
              >
                Regenerar Token
              </BaseButton>
            </div>
          </div>

          <!-- SECCIÓN 2: Snippet de 1 Clic para Claude Desktop -->
          <div class="pt-3 border-t border-dm-text-0/10 space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div class="space-y-0.5">
                <h4 class="text-xs font-semibold text-dm-text-0">
                  Configuración para Claude Desktop
                </h4>
                <p class="text-[11px] text-dm-text-muted">
                  Pega este contenido en tu archivo
                  <code class="text-dm-primary font-mono text-[11px]">
                    ~/.config/Claude/claude_desktop_config.json
                  </code>
                  para conectar Claude Desktop a tus medidores.
                </p>
              </div>

              <BaseButton
                tipo="button"
                variante="primario"
                class="!px-4 !py-2 text-xs shrink-0"
                data-test="btn-copiar-config-claude"
                @click="
                  copiarAlPortapapeles(configClaudeJson, '¡Configuración copiada al portapapeles!')
                "
              >
                Copiar Configuración de Claude Desktop
              </BaseButton>
            </div>

            <!-- Acordeón / Vista previa del JSON -->
            <div>
              <button
                type="button"
                class="text-[11px] text-dm-primary hover:underline cursor-pointer flex items-center gap-1 font-medium"
                @click="acordeonClaudeAbierto = !acordeonClaudeAbierto"
              >
                <span>{{ acordeonClaudeAbierto ? 'Ocultar' : 'Ver' }} configuración JSON</span>
                <span class="text-[10px]">{{ acordeonClaudeAbierto ? '▲' : '▼' }}</span>
              </button>

              <div
                v-if="acordeonClaudeAbierto"
                data-test="snippet-claude-desktop"
                class="mt-2 rounded-xl border border-dm-border-0 bg-dm-bg-0/90 p-3"
              >
                <pre class="font-mono text-[11px] text-dm-text-0 overflow-x-auto">{{
                  configClaudeJson
                }}</pre>
              </div>
            </div>
          </div>
        </section>

        <!-- SECCIÓN 3: Aplicaciones Conectadas OAuth 2.0 PKCE -->
        <section class="space-y-3" data-test="seccion-oauth-apps">
          <div>
            <h3 class="text-sm font-semibold text-dm-text-0">
              Aplicaciones Conectadas (OAuth 2.0)
            </h3>
            <p class="text-xs text-dm-text-muted">
              Aplicaciones y asistentes web autorizados a acceder a telemetría y reportes.
            </p>
          </div>

          <!-- Estado vacío -->
          <div
            v-if="aplicaciones.length === 0"
            data-test="sin-aplicaciones"
            class="rounded-xl border border-dashed border-dm-text-0/15 p-5 text-center text-xs text-dm-text-muted"
          >
            <p>No tienes aplicaciones externas ni asistentes autorizados mediante OAuth 2.0.</p>
            <p class="text-[11px] text-dm-text-muted/70 mt-1">
              Al vincular una herramienta (por ejemplo, Claude.ai Web), aparecerá aquí y podrás
              revocar su acceso en cualquier momento.
            </p>
          </div>

          <!-- Lista de aplicaciones -->
          <ul
            v-else
            class="divide-y divide-dm-text-0/10 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 px-4"
            data-test="lista-aplicaciones-conectadas"
          >
            <li
              v-for="app in aplicaciones"
              :key="app.client_id"
              class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
              :data-test="`app-${app.client_id}`"
            >
              <div class="space-y-1">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-dm-text-0">{{ app.nombre }}</span>
                  <BaseBadge etiqueta="Activo" variante="exito" />
                </div>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dm-text-muted">
                  <span
                    >ID: <code class="text-dm-text-0/80">{{ app.client_id }}</code></span
                  >
                  <span>•</span>
                  <span>Permisos: {{ app.scopes.join(', ') }}</span>
                  <span>•</span>
                  <span>Conectado el {{ formatearFecha(app.conectado_en) }}</span>
                </div>
              </div>

              <div class="sm:shrink-0">
                <BaseButton
                  tipo="button"
                  variante="secundario"
                  class="!px-3 !py-1.5 text-xs text-dm-danger hover:border-dm-danger w-full sm:w-auto"
                  :deshabilitado="revocandoId === app.client_id"
                  :data-test="`btn-revocar-${app.client_id}`"
                  @click="revocarApp(app.client_id)"
                >
                  {{ revocandoId === app.client_id ? 'Revocando...' : 'Revocar acceso' }}
                </BaseButton>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>

    <!-- Modal de confirmación para Regenerar Token MCP -->
    <div
      v-if="modalRegenerarAbierto"
      data-test="modal-confirmar-regenerar"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-regenerar-titulo"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div
        class="relative w-full max-w-md rounded-2xl border border-dm-border-0 bg-dm-surface-0 p-6 shadow-2xl space-y-4"
      >
        <div class="space-y-1">
          <h3 id="modal-regenerar-titulo" class="text-base font-semibold text-dm-text-0">
            ¿Regenerar Token MCP?
          </h3>
          <p class="text-xs text-dm-text-muted leading-relaxed">
            Esta acción invalidará inmediatamente tu token actual. Cualquier integración o cliente
            local (como Claude Desktop) dejará de funcionar hasta que actualices su archivo de
            configuración con el nuevo token.
          </p>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-dm-border-0/50">
          <BaseButton
            tipo="button"
            variante="secundario"
            class="text-xs"
            :deshabilitado="regenerando"
            @click="cerrarModalRegenerar"
          >
            Cancelar
          </BaseButton>
          <BaseButton
            tipo="button"
            variante="peligro"
            class="text-xs"
            :deshabilitado="regenerando"
            data-test="btn-confirmar-regenerar-modal"
            @click="confirmarRegenerarToken"
          >
            {{ regenerando ? 'Regenerando...' : 'Confirmar y Regenerar' }}
          </BaseButton>
        </div>
      </div>
    </div>
  </BaseCard>
</template>

<style scoped>
.toast-fade-enter-active,
.toast-fade-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
