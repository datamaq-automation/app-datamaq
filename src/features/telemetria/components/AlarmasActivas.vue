<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'

import MomentoAlerta from '@/features/telemetria/components/MomentoAlerta.vue'
import ResolverAlarma from '@/features/telemetria/components/ResolverAlarma.vue'
import {
  avisoDeInstalacion,
  esCritica,
  etiquetaSeveridad,
} from '@/features/telemetria/dominio/alerta'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

/**
 * Alarmas sin resolver de la planta, siempre a la vista. Se resuelven desde «Notificaciones» y, en el
 * teléfono, que no tiene ese panel, desde acá.
 */
const props = defineProps<{
  /** Medidores de la planta: la API devuelve las alarmas de toda la organización. */
  dispositivosIds: string[]
  /** El rol puede resolver alarmas. */
  puedeResolver?: boolean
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

const seccion = ref<HTMLElement | null>(null)
const resolviendoId = ref<number | null>(null)
const errorResolver = ref<{ id: number; texto: string } | null>(null)
const aviso = ref('')

async function resolver(id: number): Promise<void> {
  if (resolviendoId.value !== null) return
  resolviendoId.value = id
  errorResolver.value = null
  aviso.value = ''
  await alertas.resolver(id)
  resolviendoId.value = null
  // El store no lanza: si la alarma sigue abierta, no se resolvió.
  if (alertas.abiertas.some((alerta) => alerta.id === id)) {
    errorResolver.value = { id, texto: alertas.error ?? 'Probá de nuevo.' }
    return
  }
  aviso.value = 'Alarma resuelta.'
  await nextTick()
  seccion.value?.focus()
}
</script>

<template>
  <section
    ref="seccion"
    tabindex="-1"
    aria-label="Alarmas"
    data-test="alarmas-activas"
    class="mb-3 text-sm outline-none sm:mb-4"
  >
    <p role="status" class="text-dm-success md:hidden">{{ aviso }}</p>
    <ul
      v-if="activas.length > 0"
      class="flex flex-col gap-1 border-l-4 py-1 pl-3"
      :class="hayCritica ? 'border-dm-danger' : 'border-dm-warning'"
    >
      <li v-for="alerta in visibles" :key="alerta.id" class="text-dm-text-0">
        <strong :class="esCritica(alerta.severidad) ? 'text-dm-danger' : 'text-dm-warning'">{{
          etiquetaSeveridad(alerta.severidad)
        }}</strong>
        {{ alerta.mensaje }} {{ avisoDeInstalacion(alerta) }}
        <MomentoAlerta
          :iso="alerta.disparada_en"
          :equipo-inactivo="dispositivos.esInactivo(alerta.dispositivo_id)"
        />
        <!-- En escritorio las dos están en «Notificaciones»: el Dashboard tiene un tope de controles. -->
        <div class="flex flex-wrap items-center gap-x-4 md:hidden">
          <RouterLink
            data-test="asistencia-alarma"
            :to="{
              name: 'asistencia',
              query: { motivo: 'alarma', dispositivo: alerta.dispositivo_id },
            }"
            :aria-label="`Pedir asistencia: ${alerta.mensaje}`"
            class="inline-flex min-h-[48px] items-center font-semibold text-dm-text-0 underline underline-offset-4"
            >Pedir asistencia</RouterLink
          >
          <ResolverAlarma
            v-if="puedeResolver"
            :mensaje="alerta.mensaje"
            :enviando="resolviendoId === alerta.id"
            :error="errorResolver?.id === alerta.id ? errorResolver.texto : null"
            @confirmar="resolver(alerta.id)"
          />
        </div>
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
