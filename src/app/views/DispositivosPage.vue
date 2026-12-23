<script setup lang="ts">
import { storeToRefs } from 'pinia'

import { useAuthStore } from '@/features/auth/stores/authStore'
import DispositivosView from '@/features/telemetria/views/DispositivosView.vue'

const { puedeEscribir, esSuperAdmin } = storeToRefs(useAuthStore())
</script>

<template>
  <DispositivosView :puede-escribir="puedeEscribir" :puede-calibrar="esSuperAdmin" />
</template>
