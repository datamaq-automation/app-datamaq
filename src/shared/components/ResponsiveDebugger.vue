<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const ancho = ref(window.innerWidth)
const alto = ref(window.innerHeight)

function actualizarDimensiones(): void {
  ancho.value = window.innerWidth
  alto.value = window.innerHeight
}

const breakpoint = computed(() => {
  if (ancho.value < 640) return 'sm'
  if (ancho.value < 768) return 'md'
  if (ancho.value < 1024) return 'lg'
  return 'xl'
})

onMounted(() => {
  window.addEventListener('resize', actualizarDimensiones)
})

onUnmounted(() => {
  window.removeEventListener('resize', actualizarDimensiones)
})
</script>

<template>
  <div
    v-if="import.meta.env.DEV"
    class="fixed bottom-2 right-2 z-50 rounded-full bg-black/80 px-3 py-1 text-xs font-mono text-white"
  >
    {{ ancho }}×{{ alto }} · {{ breakpoint }}
  </div>
</template>
