<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import MomentoAlerta from '@/features/telemetria/components/MomentoAlerta.vue'
import { esCritica } from '@/features/telemetria/dominio/alerta'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

/** Alarmas sin resolver de la planta, siempre a la vista. Se resuelven desde «Notificaciones». */
const props = defineProps<{
  /** Medidores de la planta: la API devuelve las alarmas de toda la organización. */
  dispositivosIds: string[]
}>()

const MAXIMO_VISIBLE = 3
const alertas = useAlertasStore()
const dispositivos = useDispositivosStore()
// «Notificaciones» está en la barra lateral, que el teléfono no tiene: ahí la lista se abre acá.
const verTodas = ref(false)

// Por el enlace en vivo solo llegan las nuevas; al entrar a la app el pedido ya lo hizo `App.vue`.
onMounted(() => {
  if (!alertas.cargando) void alertas.cargar(undefined, true)
})

const activas = computed(() =>
  alertas.abiertas
    .filter((alerta) => props.dispositivosIds.includes(alerta.dispositivo_id))
    .sort((a, b) => Number(esCritica(b.severidad)) - Number(esCritica(a.severidad))),
)
const visibles = computed(() =>
  verTodas.value ? activas.value : activas.value.slice(0, MAXIMO_VISIBLE),
)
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
        <MomentoAlerta
          :iso="alerta.disparada_en"
          :equipo-inactivo="dispositivos.esInactivo(alerta.dispositivo_id)"
        />
        <!-- En escritorio está en «Notificaciones»: el Dashboard tiene un tope de controles. -->
        <RouterLink
          data-test="asistencia-alarma"
          :to="{
            name: 'asistencia',
            query: { motivo: 'alarma', dispositivo: alerta.dispositivo_id },
          }"
          :aria-label="`Pedir asistencia: ${alerta.mensaje}`"
          class="ml-2 inline-block py-1 font-semibold text-dm-text-0 underline underline-offset-4 md:hidden"
          >Pedir asistencia</RouterLink
        >
      </li>
      <li v-if="activas.length > visibles.length" class="text-dm-text-muted">
        <span class="hidden md:inline"
          >y {{ activas.length - visibles.length }} más en Notificaciones</span
        >
        <button
          type="button"
          data-test="ver-todas-alarmas"
          class="min-h-[48px] cursor-pointer font-semibold text-dm-text-0 underline md:hidden"
          @click="verTodas = true"
        >
          Ver {{ activas.length - visibles.length }} más
        </button>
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
