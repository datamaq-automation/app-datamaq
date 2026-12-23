<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { LIMITE_CASOS, listarCasos } from '@/core/services/asistencia'
import type { CasoResumen, EstadoCaso } from '@/core/types/asistencia'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import {
  ESTADOS_CASO,
  etiquetaEstado,
  tituloMotivo,
} from '@/features/asistencia/dominio/asistencia'
import { formatearMomento } from '@/shared/utils/format'

defineProps<{
  /** DataMaq ve los casos de todos los clientes y los filtra por estado. */
  esSuperadmin: boolean
}>()

const casos = ref<CasoResumen[]>([])
const cargando = ref(true)
const error = ref(false)
const estado = ref<EstadoCaso | ''>('')
let ultimoPedido = 0

async function recargar(): Promise<void> {
  const pedido = ++ultimoPedido
  cargando.value = true
  error.value = false
  try {
    const recibidos = await listarCasos(estado.value || undefined)
    if (pedido === ultimoPedido) casos.value = recibidos
  } catch {
    if (pedido === ultimoPedido) error.value = true
  } finally {
    if (pedido === ultimoPedido) cargando.value = false
  }
}
onMounted(recargar)
defineExpose({ recargar })
</script>

<template>
  <section aria-labelledby="titulo-casos" data-test="lista-casos">
    <div class="mb-2 flex flex-wrap items-center gap-3">
      <h2 id="titulo-casos" class="mr-auto text-base font-semibold text-dm-text-0">Casos</h2>
      <label v-if="esSuperadmin" class="flex items-center gap-2 text-sm text-dm-text-muted">
        Estado
        <select
          v-model="estado"
          data-test="filtro-estado"
          class="min-h-[48px] rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 text-dm-text-0"
          @change="recargar"
        >
          <option value="">Todos</option>
          <option v-for="opcion in ESTADOS_CASO" :key="opcion.id" :value="opcion.id">
            {{ opcion.etiqueta }}
          </option>
        </select>
      </label>
    </div>

    <p v-if="cargando" role="status" class="text-sm text-dm-text-muted">Cargando casos…</p>
    <div v-else-if="error" class="flex flex-wrap items-center gap-x-6 text-sm">
      <p role="alert" class="text-dm-danger">No pudimos cargar los casos.</p>
      <button
        type="button"
        class="min-h-[48px] cursor-pointer font-semibold text-dm-text-0 underline underline-offset-4"
        @click="recargar"
      >
        Reintentar
      </button>
      <EnlaceWhatsapp />
    </div>
    <p v-else-if="casos.length === 0" class="text-sm text-dm-text-muted">No hay casos.</p>
    <template v-else>
      <ul class="divide-y divide-dm-text-0/10">
        <li v-for="caso in casos" :key="caso.id">
          <RouterLink
            data-test="fila-caso"
            :to="{ name: 'asistencia-caso', params: { id: caso.id } }"
            class="block min-h-[56px] py-3 text-sm text-dm-text-0 no-underline hover:bg-dm-surface-1"
          >
            <span class="flex justify-between gap-4">
              <strong>{{ tituloMotivo(caso.motivo) }}</strong>
              <span class="shrink-0">{{ etiquetaEstado(caso.estado) }}</span>
            </span>
            <span class="block text-dm-text-muted">
              {{ caso.planta_nombre }} · {{ caso.dispositivo_nombre ?? 'Toda la planta' }} ·
              {{ formatearMomento(caso.creado_en)
              }}<template v-if="caso.creado_por_mi"> · Lo pediste vos</template>
            </span>
            <strong
              v-if="caso.respuestas_sin_leer > 0"
              data-test="respuesta-nueva"
              class="block text-dm-warning"
              >Respuesta nueva</strong
            >
          </RouterLink>
        </li>
      </ul>
      <p v-if="casos.length >= LIMITE_CASOS" class="mt-2 text-xs text-dm-text-muted">
        Se muestran los {{ LIMITE_CASOS }} más nuevos.
      </p>
    </template>
  </section>
</template>
