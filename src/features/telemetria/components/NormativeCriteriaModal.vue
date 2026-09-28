<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue'

import { CRITERIOS_NORMATIVOS } from '@/features/telemetria/content/criteriosNormativos'
import { MARCA } from '@/shared/config/marca'

const props = defineProps<{
  abierto: boolean
}>()

const emit = defineEmits<{
  (e: 'cerrar'): void
}>()

const clasesPorColor = {
  primary: {
    titulo: 'text-dm-primary',
    badge: 'bg-dm-primary/15 text-dm-primary',
  },
  success: {
    titulo: 'text-dm-success',
    badge: 'bg-dm-success/15 text-dm-success',
  },
  warning: {
    titulo: 'text-dm-warning',
    badge: 'bg-dm-warning/15 text-dm-warning',
  },
  info: {
    titulo: 'text-sky-400',
    badge: 'bg-sky-500/15 text-sky-400',
  },
  neutral: {
    titulo: 'text-dm-text-0',
    badge: 'bg-dm-surface-2 text-dm-text-0',
  },
} as const

function manejarKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && props.abierto) {
    emit('cerrar')
  }
}

watch(
  () => props.abierto,
  (estaAbierto) => {
    if (estaAbierto) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
  },
)

onMounted(() => {
  window.addEventListener('keydown', manejarKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', manejarKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <div
    v-if="abierto"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-criterios-titulo"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    @keydown.esc="emit('cerrar')"
  >
    <!-- Backdrop con desenfoque -->
    <div
      data-test="modal-backdrop"
      class="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
      @click="emit('cerrar')"
    ></div>

    <!-- Contenedor del Modal -->
    <div
      class="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-dm-text-0/15 bg-dm-surface-0 p-5 sm:p-6 shadow-2xl overflow-hidden"
    >
      <!-- Cabecera -->
      <div class="flex items-center justify-between border-b border-dm-text-0/10 pb-4">
        <div class="flex items-center gap-2.5">
          <span class="text-xl">📚</span>
          <div>
            <h2 id="modal-criterios-titulo" class="text-lg font-bold text-dm-text-0 sm:text-xl">
              Criterios y Normativas Electrotécnicas
            </h2>
            <p class="text-xs text-dm-text-muted">
              Fundamentos normativos y umbrales de disparo aplicados en la plataforma
              {{ MARCA.nombreCorto }}
            </p>
          </div>
        </div>

        <button
          data-test="btn-cerrar-modal"
          type="button"
          aria-label="Cerrar modal"
          class="rounded-lg p-1.5 text-dm-text-muted transition hover:bg-dm-surface-1 hover:text-dm-text-0 cursor-pointer"
          @click="emit('cerrar')"
        >
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <!-- Cuerpo / Grilla Dinámica de Criterios -->
      <div class="flex flex-col gap-4 overflow-y-auto py-4 pr-1 text-xs sm:text-sm">
        <div
          v-for="criterio in CRITERIOS_NORMATIVOS"
          :key="criterio.id"
          :data-test="`criterio-${criterio.id}`"
          class="flex flex-col gap-2 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4"
        >
          <!-- Título y Badge del Criterio -->
          <div class="flex items-center justify-between gap-2">
            <h3
              class="font-bold text-xs sm:text-sm"
              :class="clasesPorColor[criterio.colorClase].titulo"
            >
              {{ criterio.numero }}. {{ criterio.titulo }} &mdash; {{ criterio.norma }}
            </h3>
            <span
              class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold"
              :class="clasesPorColor[criterio.colorClase].badge"
            >
              {{ criterio.limiteBadge }}
            </span>
          </div>

          <!-- Descripción Principal -->
          <p class="text-dm-text-muted">
            {{ criterio.descripcion }}
          </p>

          <!-- Puntos de Detalle (si existen) -->
          <ul
            v-if="criterio.puntosDetalle && criterio.puntosDetalle.length > 0"
            class="list-disc pl-5 text-dm-text-muted space-y-1"
          >
            <li v-for="(punto, idx) in criterio.puntosDetalle" :key="idx">
              <strong>{{ punto.etiqueta }}:</strong> {{ punto.descripcion }}
            </li>
          </ul>

          <!-- Badges de Conductores (si existen) -->
          <div
            v-if="criterio.conductores && criterio.conductores.length > 0"
            class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1"
          >
            <div
              v-for="cond in criterio.conductores"
              :key="cond.fase"
              class="flex items-center gap-2 rounded-lg border p-2"
              :class="cond.bordeClase"
            >
              <span
                class="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold"
                :class="cond.badgeClase"
              >
                {{ cond.fase }}
              </span>
              <span class="text-xs font-semibold" :class="cond.textoColorClase">
                {{ cond.colorNombre }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Pie del Modal -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 border-t border-dm-text-0/10 pt-4"
      >
        <a
          data-test="link-web-normativas"
          href="https://datamaq.com.ar/normativas"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-dm-primary hover:underline"
        >
          <span>Ver guía completa y calculadora de multas en datamaq.com.ar</span>
          <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        </a>

        <button
          type="button"
          class="rounded-lg bg-dm-surface-2 px-4 py-2 text-xs font-bold text-dm-text-0 transition hover:bg-dm-surface-3 cursor-pointer"
          @click="emit('cerrar')"
        >
          Entendido / Cerrar
        </button>
      </div>
    </div>
  </div>
</template>
