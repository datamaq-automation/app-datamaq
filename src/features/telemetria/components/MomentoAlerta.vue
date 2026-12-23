<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

import { formatearMomentoAlerta } from '@/features/telemetria/dominio/alerta'

defineProps<{
  iso: string
  /** El equipo está dado de baja: la alarma se muestra igual, con la aclaración. */
  equipoInactivo?: boolean
}>()

// Una pantalla puede quedar abierta de un día para el otro: sin reloj, la alarma seguiría sin fecha.
const ahora = ref(new Date())
let reloj: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  reloj = setInterval(() => (ahora.value = new Date()), 60_000)
})
onUnmounted(() => clearInterval(reloj))
</script>

<template>
  <span class="text-dm-text-muted"
    >{{ formatearMomentoAlerta(iso, ahora)
    }}<template v-if="equipoInactivo"> · equipo inactivo</template></span
  >
</template>
