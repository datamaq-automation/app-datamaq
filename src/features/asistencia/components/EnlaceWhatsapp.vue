<script setup lang="ts">
import { URL_WHATSAPP_SOPORTE } from '@/shared/config/constants'
</script>

<template>
  <a
    :href="URL_WHATSAPP_SOPORTE"
    target="_blank"
    rel="noopener noreferrer"
    data-test="asistencia-whatsapp"
    class="inline-flex min-h-[48px] items-center font-semibold text-dm-text-0 underline underline-offset-4"
    >Escribir por WhatsApp<span class="sr-only"> (abre en otra pestaña)</span></a
  >
</template>
