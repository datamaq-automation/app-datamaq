<script setup lang="ts">
import { ref } from 'vue'

import MomentoAlerta from '@/features/telemetria/components/MomentoAlerta.vue'
import {
  avisoDeInstalacion,
  esCritica,
  etiquetaSeveridad,
} from '@/features/telemetria/dominio/alerta'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useMenuDesplegable } from '@/shared/composables/useMenuDesplegable'

const alertasStore = useAlertasStore()
const dispositivos = useDispositivosStore()
const filtroBuzon = ref<'abiertas' | 'historial'>('abiertas')
const resolviendoId = ref<number | null>(null)
const errorResolver = ref<{ id: number; texto: string } | null>(null)

async function resolver(id: number): Promise<void> {
  if (resolviendoId.value !== null) return
  resolviendoId.value = id
  errorResolver.value = null
  await alertasStore.resolver(id)
  resolviendoId.value = null
  // El store no lanza: si la alarma sigue abierta, no se resolvió.
  if (alertasStore.abiertas.some((alerta) => alerta.id === id))
    errorResolver.value = { id, texto: alertasStore.error ?? 'Probá de nuevo.' }
}

const {
  abierto: menuNotificacionesAbierto,
  contenedorRef: menuNotificacionesRef,
  alternar: alternarMenuNotificaciones,
  cerrar: cerrarMenuNotificaciones,
} = useMenuDesplegable()
</script>

<template>
  <!-- Buzón de Notificaciones en Sidebar -->
  <div ref="menuNotificacionesRef" class="relative" @keydown.escape="cerrarMenuNotificaciones">
    <button
      data-test="boton-notificaciones"
      type="button"
      class="flex w-full items-center justify-between rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 px-3 py-2 text-xs font-semibold text-dm-text-0 transition hover:bg-dm-surface-1 cursor-pointer"
      aria-haspopup="menu"
      :aria-expanded="menuNotificacionesAbierto"
      @click="alternarMenuNotificaciones"
    >
      <div class="flex items-center gap-2">
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        <span>Notificaciones</span>
      </div>
      <span
        v-if="alertasStore.abiertas.length > 0"
        class="rounded-full bg-dm-danger px-2 py-0.5 text-[10px] font-bold text-white"
      >
        {{ alertasStore.abiertas.length > 9 ? '9+' : alertasStore.abiertas.length }}
      </span>
    </button>

    <!-- Panel Flotante de Notificaciones en Sidebar -->
    <div
      v-if="menuNotificacionesAbierto"
      data-test="menu-notificaciones-panel"
      role="menu"
      class="absolute bottom-full left-0 z-50 mb-2 w-full overflow-hidden rounded-xl border border-dm-text-0/10 bg-dm-surface-0 shadow-2xl backdrop-blur-xl"
    >
      <div class="flex flex-col border-b border-dm-text-0/10 bg-dm-surface-1/40 p-2 gap-1.5">
        <div class="flex items-center justify-between px-1">
          <span class="text-xs font-bold text-dm-text-0">Centro de Notificaciones</span>
          <span
            class="rounded-full bg-dm-accent/15 px-2 py-0.5 text-[10px] font-semibold text-dm-accent"
          >
            {{ alertasStore.abiertas.length }} pendientes
          </span>
        </div>
        <div class="flex rounded-lg bg-dm-surface-0 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            class="flex-1 rounded-md py-1 text-center transition cursor-pointer"
            :class="
              filtroBuzon === 'abiertas'
                ? 'bg-dm-primary/15 text-dm-primary font-bold'
                : 'text-dm-text-muted hover:text-dm-text-0'
            "
            @click="filtroBuzon = 'abiertas'"
          >
            Abiertas ({{ alertasStore.abiertas.length }})
          </button>
          <button
            type="button"
            class="flex-1 rounded-md py-1 text-center transition cursor-pointer"
            :class="
              filtroBuzon === 'historial'
                ? 'bg-dm-primary/15 text-dm-primary font-bold'
                : 'text-dm-text-muted hover:text-dm-text-0'
            "
            @click="filtroBuzon = 'historial'"
          >
            Historial ({{ alertasStore.items.filter((a) => a.esta_resuelta).length }})
          </button>
        </div>
      </div>

      <div class="max-h-64 overflow-y-auto divide-y divide-dm-text-0/5">
        <!-- Vista Pestaña Abiertas -->
        <template v-if="filtroBuzon === 'abiertas'">
          <template v-if="alertasStore.abiertas.length > 0">
            <div
              v-for="alerta in alertasStore.abiertas"
              :key="alerta.id"
              data-test="notificacion"
              class="p-3 text-xs transition-colors hover:bg-dm-surface-1/50"
            >
              <!-- En una columna: el panel es angosto y el mensaje se tiene que leer entero. -->
              <p class="break-words font-semibold text-dm-text-0">{{ alerta.mensaje }}</p>
              <p v-if="avisoDeInstalacion(alerta)" class="mt-1 text-dm-text-0">
                {{ avisoDeInstalacion(alerta) }}
              </p>
              <p class="mt-1 text-[11px] text-dm-text-muted">
                <strong
                  :class="esCritica(alerta.severidad) ? 'text-dm-danger' : 'text-dm-warning'"
                  >{{ etiquetaSeveridad(alerta.severidad) }}</strong
                >
                ·
                <MomentoAlerta
                  :iso="alerta.disparada_en"
                  :equipo-inactivo="dispositivos.esInactivo(alerta.dispositivo_id)"
                />
              </p>
              <div class="mt-1 flex flex-wrap items-center justify-between gap-x-2">
                <RouterLink
                  data-test="asistencia-alarma"
                  :to="{
                    name: 'asistencia',
                    query: { motivo: 'alarma', dispositivo: alerta.dispositivo_id },
                  }"
                  :aria-label="`Pedir asistencia: ${alerta.mensaje}`"
                  class="inline-block py-1 font-semibold text-dm-text-0 underline underline-offset-4"
                  @click="cerrarMenuNotificaciones"
                  >Pedir asistencia</RouterLink
                >
                <button
                  data-test="boton-resolver"
                  type="button"
                  class="shrink-0 cursor-pointer rounded-lg px-2 py-1 font-semibold text-dm-accent transition hover:bg-dm-accent/10 active:scale-95"
                  title="Resolver"
                  :aria-disabled="resolviendoId !== null"
                  @click.stop="resolver(alerta.id)"
                >
                  {{ resolviendoId === alerta.id ? 'Resolviendo…' : 'Resolver' }}
                </button>
              </div>
              <p
                v-if="errorResolver?.id === alerta.id"
                role="alert"
                data-test="error-resolver"
                class="mt-1 break-words text-dm-danger"
              >
                No se pudo resolver. {{ errorResolver.texto }}
              </p>
            </div>
          </template>
          <div v-else class="p-4 text-center text-xs text-dm-text-muted">
            🔔 No hay notificaciones pendientes.
          </div>
        </template>

        <!-- Vista Pestaña Historial (Resueltas) -->
        <template v-else>
          <template v-if="alertasStore.items.filter((a) => a.esta_resuelta).length > 0">
            <div
              v-for="alerta in alertasStore.items.filter((a) => a.esta_resuelta).slice(0, 6)"
              :key="alerta.id"
              class="p-3 text-xs opacity-75 hover:opacity-100 transition-opacity"
            >
              <p class="break-words font-semibold text-dm-text-0 line-through">
                {{ alerta.mensaje }}
              </p>
              <p class="mt-1 text-[11px] text-dm-text-muted">
                <span class="font-medium text-dm-success">Resuelta</span>
                <template v-if="alerta.resuelta_en">
                  · <MomentoAlerta :iso="alerta.resuelta_en" />
                </template>
              </p>
            </div>
          </template>
          <div v-else class="p-4 text-center text-xs text-dm-text-muted">
            📋 Sin historial de notificaciones resueltas.
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
