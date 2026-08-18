<script setup lang="ts">
import LoginForm from '@/features/auth/components/LoginForm.vue'
import { SITIO_URL } from '@/shared/config/constants'
</script>

<template>
  <main class="flex min-h-screen items-center justify-center bg-dm-bg-0 p-4">
    <div class="w-full max-w-sm">
      <h1 class="mb-6 text-center text-3xl font-bold text-dm-text-0">DataMaq</h1>
      <LoginForm />
      <p class="mt-4 text-center">
        <a :href="SITIO_URL" class="text-sm text-dm-text-muted hover:text-dm-text-0">
          Volver a datamaq.com.ar
        </a>
      </p>
    </div>
  </main>
</template>
