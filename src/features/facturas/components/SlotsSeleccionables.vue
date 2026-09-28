<script setup lang="ts">
import { computed } from 'vue'

// Zonas de click superpuestas a los slots del gráfico (mismo reparto que calcularBarrasPorSlot:
// ancho de trazado / n). Quedan fuera del orden de tabulación: el camino por teclado es la tabla
// (WCAG 2.1.1), así no se suman 3 × n paradas redundantes.
const props = defineProps<{
  periodos: { periodo: string; seleccionable: boolean }[]
  seleccionado: string | null
  paddingLeft: number
  paddingRight: number
  ancho: number
}>()

const emit = defineEmits<{ seleccionar: [periodo: string] }>()

const estiloArea = computed(() => ({
  left: `${(props.paddingLeft / props.ancho) * 100}%`,
  right: `${(props.paddingRight / props.ancho) * 100}%`,
}))
</script>

<template>
  <div class="absolute inset-y-0 flex" :style="estiloArea" aria-hidden="true">
    <button
      v-for="slot in periodos"
      :key="slot.periodo"
      type="button"
      tabindex="-1"
      data-testid="slot-periodo"
      :data-seleccionado="slot.periodo === seleccionado"
      :disabled="!slot.seleccionable"
      :title="slot.seleccionable ? `Ver factura ${slot.periodo}` : undefined"
      class="flex-1 rounded-md transition-colors enabled:cursor-pointer enabled:hover:bg-dm-text-0/5"
      :class="slot.periodo === seleccionado ? 'bg-dm-primary/10 ring-1 ring-dm-primary/40' : ''"
      @click="emit('seleccionar', slot.periodo)"
    />
  </div>
</template>
