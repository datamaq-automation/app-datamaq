<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = defineProps<{
  titulo?: string
}>()

const sectionRef = ref<HTMLElement>()

onMounted(() => {
  setTimeout(() => {
    if (sectionRef.value) {
      const rect = sectionRef.value.getBoundingClientRect()
      console.log(
        `[BaseCard] Montado. Altura real: ${rect.height.toFixed(0)}px | Clases: ${sectionRef.value.className.substring(0, 80)}`
      )
    }
  }, 100)
})
</script>

<template>
  <section
    ref="sectionRef"
    class="flex h-full min-h-0 flex-col rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
  >
    <h2 v-if="titulo" class="mb-2 text-lg font-semibold text-dm-text-0">
      {{ titulo }}
    </h2>
    <div class="flex min-h-0 flex-col">
      <slot />
    </div>
  </section>
</template>
