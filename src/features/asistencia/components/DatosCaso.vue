<script setup lang="ts">
import type { Caso } from '@/core/types/asistencia'
import ResultadoDiagnostico from '@/features/asistencia/components/ResultadoDiagnostico.vue'
import {
  PLAZO_RESPUESTA,
  etiquetaEstado,
  tituloMotivo,
} from '@/features/asistencia/dominio/asistencia'
import { formatearMomento } from '@/shared/utils/format'

defineProps<{
  caso: Caso
  esSuperadmin: boolean
  recienCreado: boolean
  /** Con respuestas, la conversación importa más que la revisión inicial. */
  revisionPlegada: boolean
}>()
</script>

<template>
  <div>
    <p v-if="recienCreado" role="status" class="mb-3 font-semibold text-dm-success">
      Recibimos tu pedido. {{ PLAZO_RESPUESTA }} Acá podés ver su estado.
    </p>
    <h1 class="text-lg font-semibold sm:text-xl">{{ tituloMotivo(caso.motivo) }}</h1>
    <p class="mb-4 text-dm-text-muted">
      {{ caso.planta_nombre }} · {{ caso.dispositivo_nombre ?? 'Toda la planta' }}
    </p>
    <dl class="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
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
    <details v-if="revisionPlegada" data-test="revision-plegada">
      <summary class="min-h-[48px] cursor-pointer py-3 text-base font-semibold">
        Qué encontramos al pedirlo
      </summary>
      <ResultadoDiagnostico :diagnostico="caso.diagnostico" />
    </details>
    <template v-else>
      <h2 class="mb-1 text-base font-semibold">Qué encontramos al pedirlo</h2>
      <ResultadoDiagnostico :diagnostico="caso.diagnostico" />
    </template>
  </div>
</template>
