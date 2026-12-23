<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { ApiError } from '@/core/http/client'
import { cambiarEstadoCaso, obtenerCaso } from '@/core/services/asistencia'
import type { Caso, EstadoCaso } from '@/core/types/asistencia'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import ResultadoDiagnostico from '@/features/asistencia/components/ResultadoDiagnostico.vue'
import {
  ESTADOS_CASO,
  etiquetaEstado,
  tituloMotivo,
} from '@/features/asistencia/dominio/asistencia'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { formatearMomento } from '@/shared/utils/format'

const props = defineProps<{ id: string; esSuperadmin: boolean }>()

const caso = ref<Caso | null>(null)
const cargando = ref(false)
const error = ref<string | null>(null)
const noExiste = ref(false)
const recienCreado = Boolean(
  (window.history.state as { recienCreado?: boolean } | null)?.recienCreado,
)

async function cargar(): Promise<void> {
  const id = props.id
  cargando.value = true
  error.value = null
  noExiste.value = false
  caso.value = null
  try {
    const recibido = await obtenerCaso(id)
    if (id === props.id) caso.value = recibido
  } catch (e) {
    if (id !== props.id) return
    noExiste.value = e instanceof ApiError && e.status === 404
    error.value = noExiste.value
      ? 'No encontramos ese caso, o no tenés acceso a su planta.'
      : e instanceof Error
        ? e.message
        : 'No pudimos cargar el caso.'
  } finally {
    if (id === props.id) cargando.value = false
  }
}
watch(() => props.id, cargar, { immediate: true })

const guardando = ref(false)
const errorEstado = ref<string | null>(null)
const otrosEstados = computed(() =>
  ESTADOS_CASO.filter((estado) => estado.id !== caso.value?.estado).map((estado) => ({
    id: estado.id,
    accion:
      caso.value?.estado === 'resuelto' && estado.id === 'abierto'
        ? 'Reabrir'
        : `Pasar a «${estado.etiqueta}»`,
  })),
)
async function cambiarEstado(estado: EstadoCaso): Promise<void> {
  if (guardando.value) return
  guardando.value = true
  errorEstado.value = null
  try {
    caso.value = await cambiarEstadoCaso(props.id, estado)
  } catch (e) {
    errorEstado.value = e instanceof Error ? e.message : 'No se pudo cambiar el estado.'
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl p-3 text-sm text-dm-text-0 sm:p-4">
    <RouterLink
      :to="{ name: 'asistencia' }"
      class="inline-flex min-h-[48px] items-center font-semibold text-dm-text-0 underline underline-offset-4"
      >Volver a Asistencia técnica</RouterLink
    >

    <p v-if="cargando" role="status" class="text-dm-text-muted">Cargando caso…</p>
    <template v-else-if="error">
      <h1 class="mb-2 text-lg font-semibold">Caso</h1>
      <p role="alert" class="text-dm-danger">{{ error }}</p>
      <div class="flex flex-wrap gap-x-6">
        <button
          v-if="!noExiste"
          type="button"
          class="min-h-[48px] cursor-pointer font-semibold underline underline-offset-4"
          @click="cargar"
        >
          Reintentar
        </button>
        <EnlaceWhatsapp />
      </div>
    </template>

    <template v-else-if="caso">
      <p v-if="recienCreado" role="status" class="mb-3 font-semibold text-dm-success">
        Registramos tu pedido. Acá podés ver su estado.
      </p>
      <h1 class="text-lg font-semibold sm:text-xl">{{ tituloMotivo(caso.motivo) }}</h1>
      <p class="mb-4 text-dm-text-muted">
        {{ caso.planta_nombre }} · {{ caso.dispositivo_nombre ?? 'Toda la planta' }}
      </p>

      <dl class="mb-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt class="text-dm-text-muted">Estado</dt>
        <dd class="font-semibold">
          <span role="status" data-test="estado-caso">{{ etiquetaEstado(caso.estado) }}</span>
        </dd>
        <dt class="text-dm-text-muted">Pedido</dt>
        <dd>{{ formatearMomento(caso.creado_en) }}</dd>
        <dt class="text-dm-text-muted">Último cambio</dt>
        <dd>{{ formatearMomento(caso.actualizado_en) }}</dd>
        <dt class="text-dm-text-muted">Lo pidió</dt>
        <dd data-test="autor-caso" class="min-w-0 break-words">
          {{
            esSuperadmin && caso.creado_por
              ? caso.creado_por
              : caso.creado_por_mi
                ? 'Vos'
                : 'Otra persona con acceso a la planta'
          }}
        </dd>
      </dl>

      <div v-if="esSuperadmin" data-test="cambiar-estado" class="mb-6 flex flex-wrap gap-2">
        <BaseButton
          v-for="opcion in otrosEstados"
          :key="opcion.id"
          variante="secundario"
          :deshabilitado="guardando"
          @click="cambiarEstado(opcion.id)"
          >{{ opcion.accion }}</BaseButton
        >
        <p v-if="errorEstado" role="alert" class="w-full text-dm-danger">{{ errorEstado }}</p>
      </div>

      <h2 class="mb-1 text-base font-semibold">Qué pasa</h2>
      <p class="mb-6 whitespace-pre-wrap break-words">{{ caso.descripcion }}</p>

      <h2 class="mb-1 text-base font-semibold">Qué encontramos al pedirlo</h2>
      <ResultadoDiagnostico :diagnostico="caso.diagnostico" />
    </template>
  </div>
</template>
