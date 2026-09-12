<script setup lang="ts">
import type { Dispositivo } from '@/core/types/dispositivo'
import { formatearFecha } from '@/shared/utils/format'

withDefaults(
  defineProps<{
    dispositivos: Dispositivo[]
    seleccionadoId: string | null
    puedeEscribir?: boolean
  }>(),
  { puedeEscribir: true },
)

const emit = defineEmits<{
  (e: 'seleccionar', id: string): void
  (e: 'configurar', dispositivo: Dispositivo): void
  (e: 'cargas', id: string): void
}>()

function activoTexto(activo: boolean): string {
  return activo ? 'Sí' : 'No'
}

function ubicacionTexto(tag: string | null): string {
  return tag ?? '—'
}
</script>

<template>
  <div>
    <p v-if="dispositivos.length === 0" class="text-sm text-dm-text-muted">Sin dispositivos</p>
    <div v-else class="overflow-x-auto">
      <table class="w-full min-w-160 border-collapse text-left text-sm">
        <thead>
          <tr class="border-b border-dm-border-0 text-dm-text-muted">
            <th class="px-2 py-2 font-semibold">Nombre</th>
            <th class="px-2 py-2 font-semibold">Modelo</th>
            <th class="px-2 py-2 font-semibold">Instalación</th>
            <th class="px-2 py-2 font-semibold">Estado</th>
            <th class="px-2 py-2 font-semibold">Activo</th>
            <th class="px-2 py-2 font-semibold">Última vez visto</th>
            <th class="px-2 py-2 font-semibold">Ubicación</th>
            <th class="px-2 py-2 font-semibold text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="dispositivo in dispositivos"
            :key="dispositivo.id"
            class="cursor-pointer border-b border-dm-border-0 transition hover:bg-dm-surface-2"
            :class="seleccionadoId === dispositivo.id ? 'bg-dm-primary/10' : ''"
            @click="emit('seleccionar', dispositivo.id)"
          >
            <td class="px-2 py-2 text-dm-text-0 font-medium">{{ dispositivo.nombre }}</td>
            <td class="px-2 py-2 text-dm-text-0">{{ dispositivo.modelo }}</td>
            <td class="px-2 py-2 text-dm-text-0">
              <span
                class="inline-flex items-center gap-1 rounded-md border border-dm-border-0 bg-dm-surface-0 px-2 py-0.5 text-xs font-semibold text-dm-text-muted"
              >
                {{ dispositivo.tipo_instalacion ?? 'CONSUMO' }} ({{
                  dispositivo.fases_con_ti ?? 'R,S,T'
                }})
              </span>
            </td>
            <td class="px-2 py-2 text-dm-text-0">{{ dispositivo.estado }}</td>
            <td class="px-2 py-2 text-dm-text-0">{{ activoTexto(dispositivo.esta_activo) }}</td>
            <td class="px-2 py-2 text-dm-text-0">
              {{ formatearFecha(dispositivo.visto_por_ultima_vez) }}
            </td>
            <td class="px-2 py-2 text-dm-text-0">
              {{ ubicacionTexto(dispositivo.ubicacion_tag) }}
            </td>
            <td class="px-2 py-2 text-right space-x-1" @click.stop>
              <button
                type="button"
                data-test="btn-cargas-dispositivo"
                class="inline-flex items-center gap-1 rounded-lg border border-dm-text-0/15 bg-dm-surface-1 px-2.5 py-1 text-xs font-semibold text-dm-text-0 transition hover:border-dm-accent hover:bg-dm-accent/15 hover:text-dm-accent cursor-pointer"
                title="Ver desagregación de cargas y NILM"
                @click.stop="emit('cargas', dispositivo.id)"
              >
                <span>⚡</span>
                <span>Cargas</span>
              </button>
              <button
                v-if="puedeEscribir"
                type="button"
                data-test="btn-configurar-dispositivo"
                class="inline-flex items-center gap-1 rounded-lg border border-dm-text-0/15 bg-dm-surface-1 px-2.5 py-1 text-xs font-semibold text-dm-text-0 transition hover:border-dm-primary hover:bg-dm-primary/15 hover:text-dm-primary cursor-pointer"
                title="Configurar parámetros del medidor"
                @click.stop="emit('configurar', dispositivo)"
              >
                <span>⚙️</span>
                <span>Configurar</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
