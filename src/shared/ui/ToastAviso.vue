<script setup lang="ts">
import { useAvisoRedireccion } from '@/shared/composables/useAvisoRedireccion'

const { mensaje } = useAvisoRedireccion()
</script>

<template>
  <Transition name="toast-aviso-fade">
    <div
      v-if="mensaje"
      role="status"
      aria-live="polite"
      data-test="toast-aviso"
      class="fixed inset-x-0 bottom-4 z-50 mx-auto w-fit max-w-[90vw] rounded-xl border border-dm-border-1 bg-dm-surface-1 px-4 py-2 text-center text-sm text-dm-text-0 shadow-lg"
    >
      {{ mensaje }}
    </div>
  </Transition>
</template>

<style scoped>
.toast-aviso-fade-enter-active,
.toast-aviso-fade-leave-active {
  transition: opacity 0.2s ease;
}
.toast-aviso-fade-enter-from,
.toast-aviso-fade-leave-to {
  opacity: 0;
}
</style>
