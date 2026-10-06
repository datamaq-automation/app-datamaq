<script setup lang="ts">
import { computed } from 'vue'
import type { MaquinaInferida } from '@/shared/schemas/maquina'
import BaseBadge from '@/shared/ui/BaseBadge.vue'

interface Props {
  maquina: MaquinaInferida
  onDetalles?: () => void
}

const props = defineProps<Props>()

const nivelConfianza = computed(() => {
  if (props.maquina.confianza > 0.85) return 'Alta'
  if (props.maquina.confianza > 0.7) return 'Media'
  return 'Baja'
})

const varianteConfianza = computed(() => {
  const nivel = nivelConfianza.value
  if (nivel === 'Alta') return 'exito'
  if (nivel === 'Media') return 'info'
  return 'peligro'
})

const porcentaje = computed(() => Math.round(props.maquina.confianza * 100))
</script>

<template>
  <div class="badge-inferida flex items-center gap-2">
    <BaseBadge
      :etiqueta="`🤖 Inferida — ${nivelConfianza} (${porcentaje}%)`"
      :variante="varianteConfianza"
    />
    <button
      v-if="onDetalles"
      class="text-xs font-medium text-dm-primary hover:underline"
      @click="onDetalles"
    >
      Detalles
    </button>
  </div>
</template>

<style scoped>
.badge-inferida {
  animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
