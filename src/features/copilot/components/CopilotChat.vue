<script setup lang="ts">
import { ref, computed } from 'vue'
import { useCopilotStore } from '@/features/copilot/stores/copilotStore'
import { MARCA } from '@/shared/config/marca'

const props = withDefaults(
  defineProps<{
    modoKiosk?: boolean
  }>(),
  {
    modoKiosk: false,
  },
)

const copilotStore = useCopilotStore()

const consultaTexto = ref('')
const enviando = ref(false)

const visible = computed(() => {
  return copilotStore.chatAbierto && !props.modoKiosk
})

async function alEnviar() {
  if (!consultaTexto.value.trim() || enviando.value) return
  enviando.value = true
  const texto = consultaTexto.value
  consultaTexto.value = ''
  try {
    await copilotStore.enviarConsulta(texto)
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div v-if="!props.modoKiosk" class="copilot-container">
    <!-- Botón flotante para abrir el Chatbot -->
    <button
      v-if="!copilotStore.chatAbierto"
      type="button"
      data-test="btn-abrir-copilot"
      aria-label="Abrir asistente Co-Pilot"
      class="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-dm-primary text-dm-on-primary shadow-lg transition hover:scale-105 cursor-pointer"
      @click="copilotStore.abrirChat()"
    >
      💬
    </button>

    <!-- Panel de Chat (Mobile: Bottom Sheet | Desktop: Floating Drawer) -->
    <div
      v-if="visible"
      data-test="copilot-chat-panel"
      class="fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-2xl border border-dm-border-0 bg-dm-surface-0 p-4 shadow-2xl md:inset-auto md:bottom-6 md:right-6 md:w-96 md:rounded-2xl"
    >
      <!-- Cabecera del Chat -->
      <div class="flex items-center justify-between border-b border-dm-text-0/10 pb-3 mb-3">
        <div class="flex items-center gap-2">
          <span class="text-base">🤖</span>
          <h3 class="text-sm font-bold text-dm-text-0">{{ MARCA.nombreCorto }} Co-Pilot</h3>
        </div>
        <button
          type="button"
          data-test="btn-cerrar-copilot"
          aria-label="Cerrar Co-Pilot"
          class="text-dm-text-muted hover:text-dm-text-0 cursor-pointer text-lg font-bold"
          @click="copilotStore.cerrarChat()"
        >
          ✕
        </button>
      </div>

      <!-- Lista de Mensajes -->
      <div class="flex-1 overflow-y-auto max-h-80 space-y-3 pr-1 text-xs">
        <div
          v-for="msg in copilotStore.mensajes"
          :key="msg.id"
          :class="[
            'p-3 rounded-xl max-w-[85%]',
            msg.rol === 'usuario'
              ? 'ml-auto bg-dm-primary text-dm-on-primary rounded-br-none'
              : 'mr-auto bg-dm-surface-1 text-dm-text-0 rounded-bl-none border border-dm-border-0',
          ]"
        >
          <p>{{ msg.texto }}</p>
        </div>
      </div>

      <!-- Formulario de Entrada -->
      <form class="mt-3 flex items-center gap-2" @submit.prevent="alEnviar">
        <input
          v-model="consultaTexto"
          type="text"
          data-test="input-copilot-consulta"
          placeholder="Consultar diagnóstico..."
          class="flex-1 rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2 text-xs text-dm-text-0 outline-none focus:border-dm-primary"
        />
        <button
          type="submit"
          data-test="btn-enviar-copilot"
          :disabled="enviando || !consultaTexto.trim()"
          class="rounded-xl bg-dm-primary px-3 py-2 text-xs font-bold text-dm-on-primary disabled:opacity-50 cursor-pointer"
        >
          Enviar
        </button>
      </form>
    </div>
  </div>
</template>
