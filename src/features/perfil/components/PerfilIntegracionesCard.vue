<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { listarIntegracionesUsuario, revocarIntegracionUsuario } from '@/core/services/oauth'
import type { IntegracionUsuario } from '@/core/types/oauth'
import GuiaConexionMcpClaude from '@/features/perfil/components/GuiaConexionMcpClaude.vue'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import ModalConectarMcp from '@/shared/ui/ModalConectarMcp.vue'
import { logError, logInfo, logWarn } from '@/shared/utils/logger'

// El rol lo pasa la vista de perfil (features/auth). Solo elige el texto de aceptación de la guía.
defineProps<{ rol?: string | null }>()

// Conexiones activas desde /api/v1/usuarios/integraciones (conector OAuth). Sin token personal.
const integraciones = ref<IntegracionUsuario[]>([])
const modalMcpAbierto = ref(false)

const cargando = ref(true)
const error = ref<string | null>(null)
const revocandoId = ref<string | null>(null)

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

async function cargarDatos(): Promise<void> {
  cargando.value = true
  error.value = null
  try {
    integraciones.value = await listarIntegracionesUsuario()
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'No se pudieron cargar las conexiones activas.'
    error.value = msg
    logError('perfil:integraciones:cargar_error', { error: msg })
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  void cargarDatos()
})

async function revocarConexion(clientId: string): Promise<void> {
  if (revocandoId.value) return
  revocandoId.value = clientId
  try {
    logInfo('perfil:integraciones:revocar_conexion', { clientId })
    await revocarIntegracionUsuario(clientId)
    integraciones.value = integraciones.value.filter((i) => i.client_id !== clientId)
    mostrarToast('Conexión revocada')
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
  } catch (err) {
    logWarn('perfil:integraciones:error_formatear_fecha', {
      error: err instanceof Error ? err.message : String(err),
    })
    return fechaStr
  }
}

function permisosDe(scope: string): string {
  return scope.split(' ').filter(Boolean).join(', ')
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
        Gestiona los asistentes de inteligencia artificial autorizados a consultar tus datos
        mediante el servidor MCP de DataMaq y OAuth 2.0 PKCE.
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
        Cargando conexiones...
      </div>

      <div v-else class="space-y-6">
        <!-- Conectar Asistente de IA (SSE Remoto Directo) -->
        <section
          data-test="seccion-conectar-mcp-directo"
          class="rounded-xl border border-dm-primary/30 bg-dm-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="text-base" aria-hidden="true">⚡</span>
              <h3 class="text-sm font-semibold text-dm-text-0">Conectar con Claude.ai</h3>
              <BaseBadge
                etiqueta="Web 1-Clic"
                variante="exito"
                data-test="badge-perfil-web-1clic"
              />
            </div>
            <p class="text-xs text-dm-text-muted">
              Conexión directa por Server-Sent Events (SSE) y OAuth 2.0 PKCE. Sin instalar software
              ni descargar archivos.
            </p>
          </div>
          <BaseButton
            variante="primario"
            tipo="button"
            class="text-xs shrink-0 flex items-center gap-1.5"
            data-test="btn-abrir-modal-mcp"
            @click="modalMcpAbierto = true"
          >
            <span>Conectar con Claude.ai</span>
          </BaseButton>
        </section>

        <!-- Guía de conexión con el conector OAuth, detrás de VITE_FEATURE_GUIA_MCP (apagada por defecto) -->
        <GuiaConexionMcpClaude :rol="rol" />

        <!-- Conexiones activas (OAuth 2.0 PKCE) -->
        <section class="space-y-3" data-test="seccion-oauth-apps">
          <div>
            <h3 class="text-sm font-semibold text-dm-text-0">Conexiones activas</h3>
            <p class="text-xs text-dm-text-muted">
              Asistentes y aplicaciones que autorizaste para consultar tus datos.
            </p>
          </div>

          <!-- Estado vacío -->
          <div
            v-if="integraciones.length === 0"
            data-test="sin-aplicaciones"
            class="rounded-xl border border-dashed border-dm-text-0/15 p-5 text-center text-xs text-dm-text-muted"
          >
            <p>No hay asistentes ni aplicaciones autorizados.</p>
            <p class="text-[11px] text-dm-text-muted/70 mt-1">
              Al conectar un asistente con el conector OAuth, aparecerá aquí y podrás revocar su
              acceso.
            </p>
          </div>

          <!-- Lista de conexiones -->
          <ul
            v-else
            class="divide-y divide-dm-text-0/10 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 px-4"
            data-test="lista-aplicaciones-conectadas"
          >
            <li
              v-for="app in integraciones"
              :key="app.client_id"
              class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
              :data-test="`app-${app.client_id}`"
            >
              <div class="space-y-1">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-dm-text-0">{{ app.client_name }}</span>
                  <BaseBadge etiqueta="Activo" variante="exito" />
                </div>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dm-text-muted">
                  <span
                    >ID: <code class="text-dm-text-0/80">{{ app.client_id }}</code></span
                  >
                  <span>•</span>
                  <span>Permisos: {{ permisosDe(app.scope) }}</span>
                  <span>•</span>
                  <span>Conectado el {{ formatearFecha(app.created_at) }}</span>
                </div>
              </div>

              <div class="sm:shrink-0">
                <BaseButton
                  tipo="button"
                  variante="secundario"
                  class="!px-3 !py-1.5 text-xs text-dm-danger hover:border-dm-danger w-full sm:w-auto"
                  :deshabilitado="revocandoId === app.client_id"
                  :data-test="`btn-revocar-${app.client_id}`"
                  @click="revocarConexion(app.client_id)"
                >
                  {{ revocandoId === app.client_id ? 'Revocando...' : 'Revocar acceso' }}
                </BaseButton>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>

    <!-- Modal de Onboarding y Configuración MCP (Issue #188) -->
    <ModalConectarMcp :abierto="modalMcpAbierto" :rol="rol" @cerrar="modalMcpAbierto = false" />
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
