<script setup lang="ts">
/** Fase 5 del plan de billing: refleja el estado del plan (free vs. PRO) resuelto en
 * /me — no es la barrera de seguridad real (esa vive en el backend), solo informa. */
import { computed } from 'vue'

import { useAuthStore } from '@/features/auth/stores/authStore'
import BaseBadge from '@/shared/ui/BaseBadge.vue'

const auth = useAuthStore()

const etiqueta = computed(() =>
  auth.modoFree
    ? `Plan Free — histórico de ${auth.retentionDays} días`
    : `Plan ${auth.planNombre ?? 'PRO'}`,
)
</script>

<template>
  <BaseBadge
    data-test="plan-estado-badge"
    :etiqueta="etiqueta"
    :variante="auth.modoFree ? 'neutro' : 'exito'"
  />
</template>
