<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import type { MotivoAsistencia } from '@/core/types/asistencia'
import type { Planta } from '@/core/types/planta'
import FormularioAsistencia from '@/features/asistencia/components/FormularioAsistencia.vue'
import ListaCasos from '@/features/asistencia/components/ListaCasos.vue'

defineProps<{
  plantas: Planta[]
  /** Las plantas no se pudieron cargar. */
  errorPlantas: string | null
  plantaInicial: string | null
  dispositivoInicial: string | null
  motivoInicial: MotivoAsistencia | null
  esSuperadmin: boolean
}>()

const router = useRouter()
const lista = ref<InstanceType<typeof ListaCasos> | null>(null)

function abrirCaso(id: string): void {
  void router.push({ name: 'asistencia-caso', params: { id }, state: { recienCreado: true } })
}
</script>

<template>
  <div class="mx-auto max-w-2xl p-3 sm:p-4">
    <h1 class="mb-4 text-lg font-semibold text-dm-text-0 sm:text-xl">Asistencia técnica</h1>
    <p v-if="errorPlantas" role="alert" class="mb-3 text-sm text-dm-danger">{{ errorPlantas }}</p>
    <FormularioAsistencia
      :plantas="plantas"
      :planta-inicial="plantaInicial"
      :dispositivo-inicial="dispositivoInicial"
      :motivo-inicial="motivoInicial"
      @creado="abrirCaso"
      @ya-registrado="lista?.recargar()"
    />
    <ListaCasos ref="lista" class="mt-8" :es-superadmin="esSuperadmin" />
  </div>
</template>
