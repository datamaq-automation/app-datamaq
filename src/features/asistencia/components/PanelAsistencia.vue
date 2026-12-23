<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'

import type { ContextoConversacion } from '@/core/types/asistencia'
import ChatAsistencia from '@/features/asistencia/components/ChatAsistencia.vue'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import { useAvisosAsistencia } from '@/features/asistencia/composables/useAvisosAsistencia'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'

/** Chat flotante de escritorio. No modal: el resto de la pantalla se puede seguir usando. */
defineProps<{ contexto: ContextoConversacion }>()

const store = useAsistenciaStore()
// Un aviso puede ser por algo propio: recién la cuenta dice si hay una respuesta sin leer.
useAvisosAsistencia({
  interesa: () => !store.abierto,
  buscar: () => {
    if (!store.abierto) void store.consultarSinLeer()
  },
})
onMounted(() => {
  if (!store.abierto) void store.consultarSinLeer()
})

const boton = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)

async function abrir(): Promise<void> {
  // La respuesta puede ser de otro caso: se busca, salvo que haya algo a medio escribir para este.
  if (store.hayRespuestaNueva && !store.borrador.trim()) store.empezarOtra()
  store.hayRespuestaNueva = false
  store.abierto = true
  await nextTick()
  panel.value?.focus()
}
async function enfocarCampo(): Promise<void> {
  await nextTick()
  // Si mientras cargaba la persona se fue a otra parte, no se le saca el foco.
  if (document.activeElement === panel.value) panel.value?.querySelector('textarea')?.focus()
}
async function cerrar(): Promise<void> {
  store.abierto = false
  await nextTick()
  boton.value?.focus()
  // Mientras estaba abierto pudo llegar algo de otro caso.
  await store.consultarSinLeer()
}
async function otraConsulta(): Promise<void> {
  store.empezarOtra()
  await nextTick()
  panel.value?.querySelector('textarea')?.focus()
}
</script>

<template>
  <div>
    <button
      ref="boton"
      type="button"
      data-test="btn-asistencia"
      :aria-expanded="store.abierto"
      class="fixed right-4 bottom-14 z-30 min-h-[48px] cursor-pointer rounded-full bg-dm-primary px-5 font-semibold text-dm-on-primary shadow-lg hover:bg-dm-primary-hover"
      @click="store.abierto ? cerrar() : abrir()"
    >
      {{ store.hayRespuestaNueva ? 'Asistencia · Respuesta nueva' : 'Asistencia' }}
    </button>

    <section
      v-if="store.abierto"
      ref="panel"
      role="dialog"
      aria-labelledby="titulo-panel-asistencia"
      tabindex="-1"
      data-test="panel-asistencia"
      class="fixed right-4 bottom-28 z-40 flex h-[min(600px,calc(100vh-8rem))] w-[380px] flex-col rounded-xl border border-dm-border-0 bg-dm-surface-0 text-sm text-dm-text-0 shadow-2xl outline-none"
      @keydown.escape="cerrar"
    >
      <header class="border-b border-dm-text-0/10 px-4">
        <div class="flex items-center justify-between">
          <h2 id="titulo-panel-asistencia" class="text-base font-semibold">Asistencia técnica</h2>
          <button
            type="button"
            data-test="cerrar-asistencia"
            class="min-h-[48px] cursor-pointer font-semibold underline underline-offset-4"
            @click="cerrar"
          >
            Cerrar
          </button>
        </div>
        <div class="flex justify-between">
          <button
            v-if="store.casoId !== null"
            type="button"
            data-test="otra-consulta"
            class="min-h-[48px] cursor-pointer underline underline-offset-4"
            @click="otraConsulta"
          >
            Otra consulta
          </button>
          <RouterLink
            :to="{ name: 'asistencia' }"
            class="inline-flex min-h-[48px] items-center text-dm-text-0 underline underline-offset-4"
            >Ver todos los casos</RouterLink
          >
        </div>
      </header>

      <div class="flex-1 overflow-y-auto px-4 pt-3">
        <ChatAsistencia :contexto="contexto" con-casos @listo="enfocarCampo" />
        <EnlaceWhatsapp />
      </div>
    </section>
  </div>
</template>
