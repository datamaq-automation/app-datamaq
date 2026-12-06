<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { listarIntegracionesUsuario, revocarIntegracionUsuario } from '@/core/services/oauth'
import type { IntegracionUsuario } from '@/core/types/oauth'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { logError, logInfo, logWarn } from '@/shared/utils/logger'

const integraciones = ref<IntegracionUsuario[]>([])
const cargando = ref(true)
const error = ref<string | null>(null)
const revocandoId = ref<string | null>(null)

async function cargarIntegraciones(): Promise<void> {
  cargando.value = true
  error.value = null
  try {
    integraciones.value = await listarIntegracionesUsuario()
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'No se pudieron cargar las aplicaciones conectadas.'
    error.value = msg
    logError('perfil:integraciones:cargar_error', { error: msg })
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  void cargarIntegraciones()
})

async function revocar(clientId: string): Promise<void> {
  if (revocandoId.value) return
  revocandoId.value = clientId
  error.value = null
  try {
    logInfo('perfil:integraciones:revocando', { clientId })
    await revocarIntegracionUsuario(clientId)
    integraciones.value = integraciones.value.filter((i) => i.client_id !== clientId)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'No se pudo revocar el acceso a la aplicación.'
    error.value = msg
    logError('perfil:integraciones:revocar_error', { clientId, error: msg })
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
</script>

<template>
  <BaseCard titulo="Aplicaciones Conectadas / Integraciones" data-test="card-integraciones">
    <div class="space-y-4">
      <p class="text-xs text-dm-text-muted">
        Asistentes y servicios externos autorizados para acceder a los datos y telemetría de tu
        cuenta mediante OAuth 2.0 y servidores MCP.
      </p>

      <!-- Mensaje de error general si ocurre -->
      <div
        v-if="error"
        class="flex items-center justify-between rounded-xl border border-dm-danger/30 bg-dm-danger/10 p-3 text-xs text-dm-danger"
      >
        <span>{{ error }}</span>
        <button
          type="button"
          class="underline font-semibold cursor-pointer hover:brightness-110 ml-2 shrink-0"
          @click="cargarIntegraciones"
        >
          Reintentar
        </button>
      </div>

      <!-- Estado cargando -->
      <div
        v-if="cargando"
        class="flex items-center justify-center py-6 text-xs text-dm-text-muted"
        role="status"
      >
        <span
          class="h-4 w-4 animate-spin rounded-full border-2 border-dm-primary border-t-transparent mr-2"
        />
        Cargando aplicaciones conectadas...
      </div>

      <!-- Estado vacío: sin integraciones -->
      <div
        v-else-if="integraciones.length === 0"
        data-test="sin-integraciones"
        class="rounded-xl border border-dashed border-dm-text-0/15 p-5 text-center text-xs text-dm-text-muted"
      >
        <p>No tenés aplicaciones externas ni asistentes conectados a tu cuenta.</p>
        <p class="text-[11px] text-dm-text-muted/70 mt-1">
          Al autorizar un asistente como Claude (Anthropic), aparecerá listado aquí con opción de
          revocación inmediata.
        </p>
      </div>

      <!-- Lista de aplicaciones activas -->
      <ul v-else class="divide-y divide-dm-text-0/10" data-test="lista-integraciones">
        <li
          v-for="item in integraciones"
          :key="item.client_id"
          class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
          :data-test="'integracion-' + item.client_id"
        >
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="text-sm font-semibold text-dm-text-0">{{ item.client_name }}</span>
              <BaseBadge etiqueta="Activo" variante="exito" />
            </div>

            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dm-text-muted">
              <span
                >ID: <code class="text-dm-text-0/80">{{ item.client_id }}</code></span
              >
              <span>•</span>
              <span>Permisos: {{ item.scope }}</span>
              <span v-if="item.created_at">•</span>
              <span v-if="item.created_at">Conectado el {{ formatearFecha(item.created_at) }}</span>
            </div>
          </div>

          <div class="sm:shrink-0">
            <BaseButton
              variante="secundario"
              class="text-xs text-dm-danger hover:border-dm-danger w-full sm:w-auto"
              :deshabilitado="revocandoId === item.client_id"
              :data-test="'btn-revocar-' + item.client_id"
              @click="revocar(item.client_id)"
            >
              {{ revocandoId === item.client_id ? 'Revocando...' : 'Revocar acceso' }}
            </BaseButton>
          </div>
        </li>
      </ul>
    </div>
  </BaseCard>
</template>
