<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { ContextoConversacion, MotivoAsistencia } from '@/core/types/asistencia'
import type { Planta } from '@/core/types/planta'
import FormularioAsistencia from '@/features/asistencia/components/FormularioAsistencia.vue'
import ListaCasos from '@/features/asistencia/components/ListaCasos.vue'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'

const props = defineProps<{
  plantas: Planta[]
  /** Las plantas no se pudieron cargar. */
  errorPlantas: string | null
  plantaInicial: string | null
  dispositivoInicial: string | null
  motivoInicial: MotivoAsistencia | null
  esSuperadmin: boolean
}>()

const router = useRouter()
const store = useAsistenciaStore()
if (!props.esSuperadmin) void store.consultarInicio()
const hayAsistente = computed(() => !props.esSuperadmin && store.inicio !== null)
/** Desde una alarma o un equipo se llega con el formulario empezado: queda a la vista. */
const formularioEmpezado = props.dispositivoInicial !== null || props.motivoInicial !== null
const contexto = computed<ContextoConversacion>(() => ({
  ...(props.plantaInicial && { planta_id: props.plantaInicial }),
  ...(props.dispositivoInicial && { dispositivo_id: props.dispositivoInicial }),
}))
const lista = ref<InstanceType<typeof ListaCasos> | null>(null)

function abrirCaso(id: string): void {
  void router.push({ name: 'asistencia-caso', params: { id }, state: { recienCreado: true } })
}
</script>

<template>
  <div class="mx-auto max-w-2xl p-3 sm:p-4">
    <h1 class="mb-4 text-lg font-semibold text-dm-text-0 sm:text-xl">Asistencia técnica</h1>
    <p v-if="errorPlantas" role="alert" class="mb-3 text-sm text-dm-danger">{{ errorPlantas }}</p>
    <RouterLink
      v-if="hayAsistente"
      data-test="abrir-asistente"
      :to="{ name: 'asistencia-conversacion', query: { ...contexto } }"
      class="mb-3 flex min-h-[48px] items-center justify-center rounded-xl bg-dm-primary px-4 font-semibold text-dm-on-primary no-underline hover:bg-dm-primary-hover"
      >{{
        store.conversacion?.puede_escribir ? 'Seguir la conversación' : 'Hablar con el asistente'
      }}</RouterLink
    >
    <!-- Sin asistente, el formulario es la pantalla, como siempre. -->
    <details :open="!hayAsistente || formularioEmpezado">
      <summary
        v-show="hayAsistente"
        class="min-h-[48px] cursor-pointer py-3 font-semibold text-dm-text-0"
      >
        Prefiero completar un formulario
      </summary>
      <FormularioAsistencia
        :plantas="plantas"
        :planta-inicial="plantaInicial"
        :dispositivo-inicial="dispositivoInicial"
        :motivo-inicial="motivoInicial"
        @creado="abrirCaso"
        @ya-registrado="lista?.recargar()"
      />
    </details>
    <ListaCasos ref="lista" class="mt-8" :es-superadmin="esSuperadmin" />
  </div>
</template>
