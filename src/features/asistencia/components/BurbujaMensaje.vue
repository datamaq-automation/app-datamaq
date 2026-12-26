<script setup lang="ts">
defineProps<{
  autor: string
  /** De quien está mirando: va a la derecha. */
  propia: boolean
  /** Primera de una seguidilla del mismo autor: muestra el nombre y se separa de la anterior. */
  primera: boolean
  texto: string
  hora: string
  pendiente: boolean
  deDatamaq: boolean
}>()
</script>

<template>
  <li
    data-test="mensaje"
    class="relative w-fit max-w-[82%] rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-dm-primary/50"
    :class="[
      propia ? 'self-end bg-dm-primary/20' : 'border bg-dm-surface-1',
      !propia && (deDatamaq ? 'border-dm-primary' : 'border-dm-border-0'),
      primera && (propia ? 'mt-2 rounded-tr-none' : 'mt-2 rounded-tl-none'),
    ]"
  >
    <!-- El nombre está siempre para el lector de pantalla; a la vista, una vez por seguidilla. -->
    <strong class="block text-xs" :class="{ 'sr-only': propia || !primera }">{{ autor }}</strong>
    <p class="break-words whitespace-pre-wrap [overflow-wrap:anywhere]">{{ texto }}</p>
    <p v-if="pendiente" class="mt-1 text-xs">
      Guardado. Todavía no le llegó a DataMaq; se reintenta solo.
    </p>
    <p v-if="hora" class="text-right text-xs">{{ hora }}</p>
  </li>
</template>
