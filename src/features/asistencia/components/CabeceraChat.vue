<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

import BaseIcono from '@/shared/ui/BaseIcono.vue'

defineProps<{
  /** `null`: lo mira DataMaq, que no necesita saber quién atiende. */
  atiende: 'asistente' | 'persona' | null
  /** `p` si el título de la pantalla es otro. */
  nivel: 'h1' | 'h2' | 'p'
  idTitulo?: string
  /** Se está en un caso: se puede dejar y empezar otra consulta. */
  conOtra?: boolean
  pedidos?: RouteLocationRaw
}>()
const emit = defineEmits<{ otra: [] }>()
</script>

<template>
  <header
    class="flex shrink-0 items-center gap-2 border-b border-dm-text-0/10 bg-dm-surface-0 px-1 pt-[calc(0.25rem+env(safe-area-inset-top))] pb-1"
  >
    <slot name="volver" />
    <span
      class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-dm-primary text-lg text-dm-on-primary"
      ><BaseIcono nombre="terminal"
    /></span>
    <div class="relative mr-auto min-w-0">
      <component :is="nivel" :id="idTitulo" class="text-base leading-tight font-semibold">
        <span class="sr-only">Asistencia técnica: </span>DataMaq
      </component>
      <p v-if="atiende" data-test="quien-atiende" class="text-xs text-dm-text-muted">
        {{ atiende === 'persona' ? 'Una persona de DataMaq' : 'Asistente automático' }}
      </p>
    </div>
    <button
      v-if="conOtra"
      type="button"
      data-test="otra-consulta"
      class="min-h-[48px] cursor-pointer px-1 underline underline-offset-4"
      @click="emit('otra')"
    >
      Otra consulta
    </button>
    <RouterLink
      v-if="pedidos"
      :to="pedidos"
      class="inline-flex min-h-[48px] items-center px-2 text-dm-text-0 underline underline-offset-4"
      >Mis pedidos</RouterLink
    >
  </header>
</template>
