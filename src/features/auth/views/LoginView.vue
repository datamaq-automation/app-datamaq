<script setup lang="ts">
import { computed } from 'vue'

import LoginForm from '@/features/auth/components/LoginForm.vue'
import { MARCA } from '@/shared/config/marca'
import { PRIVACIDAD_URL, SITIO_URL, TERMINOS_URL } from '@/shared/config/constants'

const dominioSitio = computed(() => SITIO_URL.replace(/^https?:\/\//, ''))
</script>

<template>
  <main
    class="flex h-screen items-start justify-center overflow-hidden bg-dm-bg-0 p-3 pt-16 sm:items-center sm:p-4 sm:pt-4"
  >
    <div class="w-full max-w-sm">
      <h1 class="mb-1 text-center text-xl font-bold text-dm-text-0 sm:mb-2 sm:text-3xl">
        {{ MARCA.nombreCorto }}
      </h1>
      <p
        v-if="MARCA.soloCooperativas"
        class="mb-3 text-center text-xs font-medium text-dm-primary sm:mb-4"
        data-test="aviso-solo-cooperativas"
      >
        Portal exclusivo para cooperativas y empresas autogestionadas
      </p>
      <LoginForm />
      <p class="mt-4 text-center text-xs text-dm-text-muted">
        Al ingresar, aceptas los
        <a
          :href="TERMINOS_URL"
          target="_blank"
          rel="noopener noreferrer"
          data-test="enlace-terminos"
          class="text-dm-text-0 underline hover:text-dm-primary"
        >
          Términos del Servicio
        </a>
        y la
        <a
          :href="PRIVACIDAD_URL"
          target="_blank"
          rel="noopener noreferrer"
          data-test="enlace-privacidad"
          class="text-dm-text-0 underline hover:text-dm-primary"
        >
          Política de Privacidad
        </a>
        de {{ MARCA.nombreCorto }}.
      </p>
      <p class="mt-3 text-center">
        <a :href="SITIO_URL" class="text-sm text-dm-text-muted hover:text-dm-text-0">
          Volver a {{ dominioSitio }}
        </a>
      </p>
    </div>
  </main>
</template>
