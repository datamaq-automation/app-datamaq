<script setup lang="ts">
import { useAuthStore } from '@/features/auth/stores/authStore'
import DispositivosView from '@/features/telemetria/views/DispositivosView.vue'

const auth = useAuthStore()
</script>

<template>
  <DispositivosView :puede-escribir="auth.puedeEscribir" :puede-calibrar="auth.esSuperAdmin" />
</template>
