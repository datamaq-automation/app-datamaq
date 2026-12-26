<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * Pantalla de chat: en el teléfono ocupa todo lo visible y, desde 768 px, una columna centrada. Con el
 * teclado abierto el navegador no achica la página: el alto se toma de lo que de verdad se ve.
 */
const raiz = ref<HTMLElement | null>(null)
const visible = typeof window === 'undefined' ? null : window.visualViewport

function medir(): void {
  // Con la página ampliada también baja el alto, y ahí no hay que achicar nada.
  if (!visible || visible.scale > 1.01) return
  raiz.value?.style.setProperty('--chat-alto', `${visible.height}px`)
  raiz.value?.style.setProperty('--chat-arriba', `${visible.offsetTop}px`)
}
onMounted(() => {
  medir()
  visible?.addEventListener('resize', medir)
  visible?.addEventListener('scroll', medir)
})
onBeforeUnmount(() => {
  visible?.removeEventListener('resize', medir)
  visible?.removeEventListener('scroll', medir)
})
</script>

<template>
  <div
    ref="raiz"
    class="marco-chat fixed inset-x-0 top-[var(--chat-arriba,0px)] z-[45] flex h-[var(--chat-alto,100dvh)] flex-col bg-dm-bg-0 text-sm text-dm-text-0 md:static md:mx-auto md:h-full md:max-w-2xl md:border-x md:border-dm-text-0/10"
  >
    <slot />
  </div>
</template>

<style>
/* Lo que queda tapado tampoco recibe el foco. */
@media (max-width: 767.98px) {
  .app-shell:has(.marco-chat) :is(.app-header, .app-footer) {
    visibility: hidden;
  }
}
</style>
