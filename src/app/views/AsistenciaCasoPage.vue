<script setup lang="ts">
import CasoView from '@/features/asistencia/views/CasoView.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

defineProps<{ id: string }>()
const auth = useAuthStore()
</script>

<template>
  <CasoView :id="id" :es-superadmin="auth.esSuperAdmin" />
</template>
