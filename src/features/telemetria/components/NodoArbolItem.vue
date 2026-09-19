<script setup lang="ts">
import { ref } from 'vue'

import type { Dispositivo } from '@/core/types/dispositivo'
import { ramaContieneSeleccion, type NodoArbol } from '@/features/telemetria/dominio/arbolUnifilar'

// Primer componente recursivo del repo: el nombre explícito es lo que permite que el template se
// refiera a sí mismo para pintar los hijos.
defineOptions({ name: 'NodoArbolItem' })

const props = withDefaults(
  defineProps<{
    rama: NodoArbol
    seleccionadoId: string | null
    nodoSeleccionadoId?: string | null
    permiteNodoAgregado?: boolean
    profundidad?: number
  }>(),
  { nodoSeleccionadoId: null, permiteNodoAgregado: false, profundidad: 0 },
)

const emit = defineEmits<{
  (e: 'seleccionar', id: string): void
  (e: 'seleccionar-nodo', nodoId: string): void
}>()

/**
 * Icono provisional por `NodoUnifilar.tipo` (vocabulario cerrado confirmado por backend:
 * acometida/transformador/tgbt/seccional/carga). Emojis placeholder hasta que se decida un sistema
 * de íconos real — no es convención IEC 60617, es solo distinción visual rápida.
 */
function iconoTipoNodo(tipo: string): string {
  switch (tipo) {
    case 'acometida':
      return '🔺'
    case 'transformador':
      return '⚡'
    case 'tgbt':
      return '🔌'
    case 'seccional':
      return '➡️'
    default:
      return '📍'
  }
}

const tieneContenido = props.rama.hijos.length > 0 || props.rama.dispositivos.length > 0

// Arranca abierta si es raíz o si la selección actual vive adentro: el usuario debe poder ver
// dónde está sin tener que desplegar a mano nivel por nivel.
const expandida = ref(
  props.profundidad === 0 ||
    ramaContieneSeleccion(props.rama, props.seleccionadoId, props.nodoSeleccionadoId),
)

const esNodoSeleccionado = () => props.rama.nodo.id === props.nodoSeleccionadoId

function elegirDispositivo(d: Dispositivo): void {
  emit('seleccionar', d.id)
}
</script>

<template>
  <div class="flex flex-col gap-0.5" :data-test="`rama-nodo-${rama.nodo.id}`">
    <div class="flex items-center gap-1.5 px-2 py-1">
      <button
        v-if="tieneContenido"
        type="button"
        data-test="btn-expandir-nodo"
        class="touch-manipulation shrink-0 rounded px-1 text-dm-text-muted hover:text-dm-text-0"
        :aria-expanded="expandida ? 'true' : 'false'"
        :aria-label="expandida ? `Colapsar ${rama.nodo.nombre}` : `Expandir ${rama.nodo.nombre}`"
        @click="expandida = !expandida"
      >
        <span aria-hidden="true">{{ expandida ? '▾' : '▸' }}</span>
      </button>
      <span v-else class="w-5 shrink-0" aria-hidden="true" />

      <span aria-hidden="true">{{ iconoTipoNodo(rama.nodo.tipo) }}</span>
      <button
        v-if="permiteNodoAgregado"
        type="button"
        data-test="nombre-nodo-arbol"
        class="truncate text-left text-sm font-medium touch-manipulation cursor-pointer hover:text-dm-text-0 transition"
        :class="esNodoSeleccionado() ? 'text-dm-text-0 font-semibold' : 'text-dm-text-muted'"
        :aria-current="esNodoSeleccionado() ? 'true' : undefined"
        @click="emit('seleccionar-nodo', rama.nodo.id)"
      >
        {{ rama.nodo.nombre }}
      </button>
      <span
        v-else
        data-test="nombre-nodo-arbol"
        class="truncate text-sm font-medium"
        :class="esNodoSeleccionado() ? 'text-dm-text-0' : 'text-dm-text-muted'"
      >
        {{ rama.nodo.nombre }}
      </span>
      <span
        v-if="rama.nodo.nivel_tension"
        class="shrink-0 rounded px-1 py-0.5 text-[10px] font-bold leading-none"
        :class="
          rama.nodo.nivel_tension === 'MT'
            ? 'bg-dm-warning/20 text-dm-warning'
            : 'bg-dm-text-0/10 text-dm-text-muted'
        "
        >{{ rama.nodo.nivel_tension }}</span
      >

      <button
        v-if="permiteNodoAgregado"
        type="button"
        data-test="btn-arbol-nodo-total"
        title="Ver la telemetría agregada de este nodo (suma de todo lo que cuelga de él)"
        class="touch-manipulation ml-auto shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold transition"
        :class="
          esNodoSeleccionado()
            ? 'bg-dm-primary/20 text-dm-text-0'
            : 'text-dm-text-muted hover:bg-dm-surface-2 hover:text-dm-text-0'
        "
        :aria-current="esNodoSeleccionado() ? 'true' : undefined"
        @click="emit('seleccionar-nodo', rama.nodo.id)"
      >
        Σ Ver total agregado
      </button>
    </div>

    <div v-if="expandida && tieneContenido" class="ml-4 flex flex-col gap-0.5">
      <button
        v-for="d in rama.dispositivos"
        :key="d.id"
        type="button"
        data-test="btn-arbol-dispositivo"
        class="touch-manipulation ml-3 truncate rounded-lg px-2 py-1 text-left text-sm"
        :class="
          d.id === seleccionadoId
            ? 'bg-dm-primary/10 text-dm-text-0'
            : 'text-dm-text-muted hover:bg-dm-surface-2 hover:text-dm-text-0'
        "
        :aria-current="d.id === seleccionadoId ? 'true' : undefined"
        @click="elegirDispositivo(d)"
      >
        <span class="flex items-center gap-1">
          <span v-if="d.id === seleccionadoId" aria-hidden="true">✓</span>
          <span>{{ d.nombre }}</span>
        </span>
      </button>

      <NodoArbolItem
        v-for="hijo in rama.hijos"
        :key="hijo.nodo.id"
        :rama="hijo"
        :seleccionado-id="seleccionadoId"
        :nodo-seleccionado-id="nodoSeleccionadoId"
        :permite-nodo-agregado="permiteNodoAgregado"
        :profundidad="profundidad + 1"
        @seleccionar="emit('seleccionar', $event)"
        @seleccionar-nodo="emit('seleccionar-nodo', $event)"
      />
    </div>
  </div>
</template>
