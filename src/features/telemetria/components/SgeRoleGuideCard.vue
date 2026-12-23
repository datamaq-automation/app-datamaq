<script setup lang="ts">
import type { SgeDocArticle } from '@/core/types/sgeDocs'

defineProps<{
  articulo: SgeDocArticle
  completada?: boolean
  firmando?: boolean
}>()

defineEmits<{
  (e: 'firmar-acuse', articuloId: string): void
}>()
</script>

<template>
  <div
    data-test="sge-card-articulo"
    class="rounded-lg border border-dm-border bg-dm-surface p-4 shadow-sm transition-all hover:border-dm-primary-hover"
  >
    <div class="flex items-start justify-between gap-2">
      <div>
        <span
          class="inline-block rounded bg-dm-primary/10 px-2 py-0.5 text-xs font-semibold text-dm-primary"
        >
          {{ articulo.categoria.toUpperCase() }}
        </span>
        <h4 class="mt-1 font-semibold text-dm-text-0">
          {{ articulo.titulo }}
        </h4>
        <p class="text-xs text-dm-text-2 mt-0.5">
          {{ articulo.referenciaIso }}
        </p>
      </div>

      <!-- Estado de Capacitación (ISO 50001 §7.2) -->
      <div>
        <span
          v-if="completada"
          data-test="badge-capacitacion-completada"
          class="inline-flex items-center gap-1 rounded bg-dm-success/15 px-2.5 py-1 text-xs font-semibold text-dm-success"
        >
          ✓ Acreditada
        </span>
        <button
          v-else
          type="button"
          data-test="btn-firmar-acuse"
          :disabled="firmando"
          class="inline-flex items-center gap-1.5 rounded-lg bg-dm-primary px-3 py-1 text-xs font-semibold text-dm-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
          @click="$emit('firmar-acuse', articulo.id)"
        >
          <span>✍️</span>
          <span>{{ firmando ? 'Firmando...' : 'Firmar acuse' }}</span>
        </button>
      </div>
    </div>

    <p class="mt-2 text-sm text-dm-text-1">
      {{ articulo.resumen }}
    </p>

    <div class="mt-3 space-y-1">
      <p class="text-xs font-bold text-dm-text-0">Puntos Clave ISO 50001:</p>
      <ul class="list-disc pl-4 text-xs text-dm-text-1 space-y-0.5">
        <li v-for="(punto, idx) in articulo.puntosClave" :key="idx">
          {{ punto }}
        </li>
      </ul>
    </div>

    <div class="mt-3 rounded border border-dm-warning/30 bg-dm-warning/5 p-2 text-xs">
      <p class="font-bold text-dm-warning">⚡ Acciones Inmediatas Recomendadas:</p>
      <ul class="mt-1 list-disc pl-4 text-dm-text-1 space-y-0.5">
        <li v-for="(accion, idx) in articulo.accionesInmediatas" :key="idx">
          {{ accion }}
        </li>
      </ul>
    </div>

    <div v-if="articulo.documentoUrl" class="mt-3 pt-2 border-t border-dm-border">
      <a
        :href="articulo.documentoUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-dm-primary hover:text-dm-primary-hover hover:underline"
        data-test="link-documento-sge"
      >
        <span>📄</span>
        <span>Descargar Informe / Documento Oficial (PDF)</span>
      </a>
    </div>
  </div>
</template>
