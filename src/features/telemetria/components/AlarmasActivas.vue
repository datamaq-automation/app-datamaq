<script setup lang="ts">
import { computed, onMounted } from 'vue'

import { esCritica, formatearHoraAlerta } from '@/features/telemetria/dominio/alerta'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'

/** Alarmas sin resolver de la planta, siempre a la vista. Se resuelven desde «Notificaciones». */
const props = defineProps<{
  /** Medidores de la planta: la API devuelve las alarmas de toda la organización. */
  dispositivosIds: string[]
}>()

const MAXIMO_VISIBLE = 3
const alertas = useAlertasStore()

// Por el enlace en vivo solo llegan las nuevas; al entrar a la app el pedido ya lo hizo `App.vue`.
onMounted(() => {
  if (!alertas.cargando) void alertas.cargar(undefined, true)
})

const activas = computed(() =>
  alertas.abiertas
    .filter((alerta) => props.dispositivosIds.includes(alerta.dispositivo_id))
    .sort((a, b) => Number(esCritica(b.severidad)) - Number(esCritica(a.severidad))),
)
const visibles = computed(() => activas.value.slice(0, MAXIMO_VISIBLE))
const hayCritica = computed(() => activas.value.some((alerta) => esCritica(alerta.severidad)))
</script>

<template>
  <section aria-label="Alarmas" data-test="alarmas-activas" class="mb-3 text-sm sm:mb-4">
    <ul
      v-if="activas.length > 0"
      class="flex flex-col gap-1 border-l-4 py-1 pl-3"
      :class="hayCritica ? 'border-dm-danger' : 'border-dm-warning'"
    >
      <li v-for="alerta in visibles" :key="alerta.id" class="text-dm-text-0">
        <strong :class="esCritica(alerta.severidad) ? 'text-dm-danger' : 'text-dm-warning'">{{
          esCritica(alerta.severidad) ? 'Crítica' : 'Aviso'
        }}</strong>
        {{ alerta.mensaje }}
        <span class="text-dm-text-muted">{{ formatearHoraAlerta(alerta.disparada_en) }}</span>
      </li>
      <li v-if="activas.length > MAXIMO_VISIBLE" class="text-dm-text-muted">
        y {{ activas.length - MAXIMO_VISIBLE }} más en Notificaciones
      </li>
    </ul>
    <p v-else-if="alertas.error" role="alert" class="text-dm-danger">
      No se pudieron cargar las alarmas.
    </p>
    <p v-else class="text-dm-text-muted">
      {{ alertas.cargando ? 'Cargando alarmas…' : 'Sin alarmas activas' }}
    </p>
  </section>
</template>
