<script setup lang="ts">
import LoginForm from '@/features/auth/components/LoginForm.vue'
import { SITIO_URL } from '@/shared/config/constants'
</script>

<template>
  <main
    class="flex h-screen items-start justify-center overflow-hidden bg-dm-bg-0 p-3 pt-16 sm:items-center sm:p-4 sm:pt-4"
  >
    <div class="w-full max-w-sm">
      <h1 class="mb-3 text-center text-xl font-bold text-dm-text-0 sm:mb-6 sm:text-3xl">DataMaq</h1>
      <LoginForm />
      <p class="mt-3 text-center">
        <a :href="SITIO_URL" class="text-sm text-dm-text-muted hover:text-dm-text-0">
          Volver a datamaq.com.ar
        </a>
      </p>
    </div>
  </main>
</template>
