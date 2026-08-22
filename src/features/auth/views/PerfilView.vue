<script setup lang="ts">
import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'

const auth = useAuthStore()
const { cerrarSesion } = useLogin()
</script>

<template>
  <main class="mx-auto max-w-3xl px-3 py-6 sm:px-4 sm:py-8">
    <h1 class="mb-4 text-2xl font-bold text-dm-text-0 sm:mb-6 sm:text-3xl">Mi cuenta</h1>
    <BaseCard titulo="Datos de la cuenta">
      <dl class="space-y-3">
        <div>
          <dt class="text-sm text-dm-text-muted">Usuario</dt>
          <dd class="text-lg font-semibold text-dm-text-0">{{ auth.usuario ?? '—' }}</dd>
        </div>
        <div>
          <dt class="text-sm text-dm-text-muted">Rol</dt>
          <dd class="text-lg font-semibold text-dm-text-0">{{ auth.rol ?? '—' }}</dd>
        </div>
      </dl>
    </BaseCard>
    <BaseButton variante="secundario" class="mt-6 w-full sm:w-auto" @click="cerrarSesion"
      >Salir</BaseButton
    >
  </main>
</template>
