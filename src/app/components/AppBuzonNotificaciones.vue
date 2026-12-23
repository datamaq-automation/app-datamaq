<script setup lang="ts">
import { ref } from 'vue'

import MomentoAlerta from '@/features/telemetria/components/MomentoAlerta.vue'
import { avisoDeInstalacion } from '@/features/telemetria/dominio/alerta'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useMenuDesplegable } from '@/shared/composables/useMenuDesplegable'

const alertasStore = useAlertasStore()
const dispositivos = useDispositivosStore()
const filtroBuzon = ref<'abiertas' | 'historial'>('abiertas')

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
              class="flex items-start justify-between p-3 text-xs transition-colors hover:bg-dm-surface-1/50 gap-2"
            >
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between font-semibold text-dm-text-0">
                  <span class="min-w-0 break-words">{{ alerta.mensaje }}</span>
                  <span class="ml-2 text-[10px] text-dm-text-muted shrink-0">{{
                    alerta.severidad
                  }}</span>
                </div>
                <p v-if="avisoDeInstalacion(alerta)" class="mt-1 text-dm-text-0">
                  {{ avisoDeInstalacion(alerta) }}
                </p>
                <div class="mt-1 text-[11px] text-dm-text-muted">
                  <MomentoAlerta
                    :iso="alerta.disparada_en"
                    :equipo-inactivo="dispositivos.esInactivo(alerta.dispositivo_id)"
                  />
                </div>
                <RouterLink
                  data-test="asistencia-alarma"
                  :to="{
                    name: 'asistencia',
                    query: { motivo: 'alarma', dispositivo: alerta.dispositivo_id },
                  }"
                  :aria-label="`Pedir asistencia: ${alerta.mensaje}`"
                  class="mt-1 inline-block py-1 font-semibold text-dm-text-0 underline underline-offset-4"
                  @click="cerrarMenuNotificaciones"
                  >Pedir asistencia</RouterLink
                >
              </div>
              <button
                data-test="boton-resolver"
                type="button"
                class="shrink-0 cursor-pointer rounded-lg px-2 py-1 font-semibold text-dm-accent transition hover:bg-dm-accent/10 active:scale-95"
                title="Resolver"
                @click.stop="alertasStore.resolver(alerta.id)"
              >
                Resolver
              </button>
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
              <div class="flex items-center justify-between font-semibold text-dm-text-0">
                <span class="min-w-0 break-words line-through">{{ alerta.mensaje }}</span>
                <span class="ml-2 text-[10px] text-dm-success font-medium shrink-0">Resuelta</span>
              </div>
              <div class="mt-1 text-[11px] text-dm-text-muted">
                <MomentoAlerta v-if="alerta.resuelta_en" :iso="alerta.resuelta_en" />
                <template v-else>Resuelta</template>
              </div>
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
