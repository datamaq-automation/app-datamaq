<script setup lang="ts">
import { ICONOS, type NombreIcono } from '@/shared/ui/iconos'

/** Siempre decorativo: lo que significa va en el texto o en el `aria-label` de al lado. */
defineProps<{ nombre: NombreIcono }>()
</script>

<template>
  <svg
    class="inline-block h-[1.25em] w-[1.25em] shrink-0 align-[-0.25em]"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    :data-icono="nombre"
  >
    <path :d="ICONOS[nombre]" />
  </svg>
</template>
