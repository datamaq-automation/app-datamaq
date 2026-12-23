<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { useCopilotStore } from '@/features/copilot/stores/copilotStore'
import { MARCA } from '@/shared/config/marca'
import ModalConectarMcp from '@/shared/ui/ModalConectarMcp.vue'

const props = withDefaults(
  defineProps<{
    modoKiosk?: boolean
    rol?: string | null
  }>(),
  {
    modoKiosk: false,
    rol: null,
  },
)

const router = useRouter()
const copilotStore = useCopilotStore()

const modalMcpAbierto = ref(false)

function abrirModalMcp() {
  modalMcpAbierto.value = true
}

const consultaTexto = ref('')
const enviando = ref(false)
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const feedRef = ref<HTMLElement | null>(null)

function volver() {
  router.back()
}

function ajustarAltura() {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 128)}px`
}

function desplazarAlFinal(suave = true) {
  void nextTick(() => {
    if (feedRef.value) {
      if (typeof feedRef.value.scrollTo === 'function') {
        feedRef.value.scrollTo({
          top: feedRef.value.scrollHeight,
          behavior: suave ? 'smooth' : 'auto',
        })
      } else {
        feedRef.value.scrollTop = feedRef.value.scrollHeight
      }
    }
  })
}

onMounted(() => {
  desplazarAlFinal(false)
})

watch(
  () => copilotStore.mensajes.length,
  () => {
    desplazarAlFinal(true)
  },
)

function alKeyDown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    void alEnviar()
  }
}

async function alEnviar() {
  const texto = consultaTexto.value.trim()
  if (!texto || enviando.value) return

  enviando.value = true
  consultaTexto.value = ''
  if (textareaRef.value) {
    textareaRef.value.style.height = 'auto'
  }

  try {
    await copilotStore.enviarConsulta(texto)
  } finally {
    enviando.value = false
    desplazarAlFinal(true)
  }
}

const puedeEnviar = computed(() => Boolean(consultaTexto.value.trim()) && !enviando.value)
</script>

<template>
  <div v-if="!props.modoKiosk" class="h-full w-full flex flex-col md:p-4">
    <!-- Panel de Chat Adaptativo (Mobile: Full-Viewport | Desktop: Centered Canvas) -->
    <div
      data-test="copilot-chat-panel"
      class="flex flex-1 flex-col overflow-hidden bg-dm-surface-0 md:max-w-3xl md:w-full md:mx-auto md:rounded-2xl md:border md:border-dm-text-0/10 md:shadow-xl"
    >
      <!-- App Bar Superior -->
      <header
        class="sticky top-0 z-10 flex items-center justify-between border-b border-dm-text-0/10 bg-dm-surface-0/95 px-4 py-3 backdrop-blur-md shrink-0"
      >
        <div class="flex items-center gap-3">
          <button
            type="button"
            data-test="btn-volver-chat"
            aria-label="Volver a la pantalla anterior"
            class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-dm-text-0/15 bg-dm-surface-1 text-dm-text-0 transition hover:bg-dm-surface-2 active:scale-95 cursor-pointer touch-manipulation"
            @click="volver"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
          </button>
          <div class="flex items-center gap-2.5">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-xl bg-dm-primary/10 text-dm-primary border border-dm-primary/20 text-lg shrink-0"
            >
              🤖
            </div>
            <div class="flex flex-col">
              <h1 class="text-sm font-bold text-dm-text-0 leading-tight">
                {{ MARCA.nombreCorto }} Co-Pilot
              </h1>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="inline-block h-2 w-2 rounded-full bg-dm-warning" />
                <span class="text-[11px] font-medium text-dm-text-muted">En desarrollo</span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            data-test="btn-conectar-mcp"
            class="inline-flex items-center gap-1.5 rounded-xl border border-dm-primary/30 bg-dm-primary/10 px-3 py-1.5 text-xs font-semibold text-dm-primary transition hover:bg-dm-primary/20 hover:border-dm-primary/50 cursor-pointer active:scale-95"
            @click="abrirModalMcp"
          >
            <span aria-hidden="true" class="text-sm">⚡</span>
            <span>Conectar con Claude.ai</span>
            <span
              data-test="badge-web-1clic"
              class="rounded-md bg-dm-primary text-[10px] font-bold text-dm-on-primary px-1.5 py-0.5 leading-none shadow-xs"
            >
              Web 1-Clic
            </span>
          </button>
        </div>
      </header>

      <!-- Banner Discreto de Desarrollo (D4) -->
      <div
        data-test="banner-asistente-desarrollo"
        class="flex items-center gap-2 border-b border-dm-primary/20 bg-dm-primary/10 px-4 py-2 text-xs font-medium text-dm-text-muted shrink-0"
        role="status"
      >
        <span class="inline-block h-2 w-2 rounded-full bg-dm-warning shrink-0" aria-hidden="true" />
        <span>Asistente en desarrollo · Diagnóstico acotado a tu planta</span>
      </div>

      <!-- Feed Conversacional Scrolleable -->
      <div
        ref="feedRef"
        class="flex-1 overflow-y-auto p-4 space-y-4 text-sm"
        role="log"
        aria-live="polite"
      >
        <div
          v-for="msg in copilotStore.mensajes"
          :key="msg.id"
          class="flex flex-col"
          :class="msg.rol === 'usuario' ? 'items-end' : 'items-start'"
        >
          <div
            :class="[
              'p-3.5 rounded-2xl max-w-[85%] sm:max-w-[75%] leading-relaxed break-words shadow-xs',
              msg.rol === 'usuario'
                ? 'bg-dm-primary text-dm-on-primary rounded-br-xs'
                : 'bg-dm-surface-1 text-dm-text-0 rounded-bl-xs border border-dm-text-0/10',
            ]"
          >
            <p class="whitespace-pre-wrap">{{ msg.texto }}</p>
          </div>
        </div>

        <!-- Indicador de carga simulada -->
        <div v-if="enviando" class="flex items-center gap-2 text-xs text-dm-text-muted py-1">
          <span class="animate-pulse">Analizando diagnóstico...</span>
        </div>
      </div>

      <!-- Barra de Composición Fija al Pie -->
      <footer
        class="sticky bottom-0 z-10 border-t border-dm-text-0/10 bg-dm-surface-0 p-3 sm:p-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shrink-0"
      >
        <!-- Sugerencia si se requiere consentimiento -->
        <div
          v-if="copilotStore.ultimoConsentimientoRequerido && !copilotStore.permiteIaRemota"
          data-test="aviso-consentimiento-requerido"
          class="mb-2 flex items-center justify-between rounded-xl border border-dm-warning/20 bg-dm-warning/10 px-3 py-2 text-xs text-dm-warning"
          role="alert"
        >
          <div class="flex items-center gap-2">
            <span aria-hidden="true">💡</span>
            <span
              >La respuesta requiere análisis avanzado. Activa la opción de IA remota para
              continuar.</span
            >
          </div>
          <button
            type="button"
            class="text-xs font-semibold text-dm-primary hover:underline cursor-pointer"
            @click="copilotStore.permiteIaRemota = true"
          >
            Habilitar
          </button>
        </div>

        <!-- Switch de Consentimiento Groq (D4.5) -->
        <div class="mb-2 flex items-center justify-between px-1">
          <label
            for="switch-consentimiento-groq"
            class="flex items-center gap-2 text-xs text-dm-text-muted hover:text-dm-text-0 cursor-pointer select-none"
          >
            <input
              id="switch-consentimiento-groq"
              v-model="copilotStore.permiteIaRemota"
              type="checkbox"
              data-test="switch-consentimiento-groq"
              class="h-4 w-4 rounded border-dm-text-0/20 bg-dm-surface-1 text-dm-primary focus:ring-dm-primary cursor-pointer"
            />
            <span>Permitir análisis avanzado con IA (Groq)</span>
          </label>
        </div>

        <form class="flex items-end gap-2" @submit.prevent="alEnviar">
          <textarea
            ref="textareaRef"
            v-model="consultaTexto"
            data-test="input-copilot-consulta"
            rows="1"
            placeholder="Escribe una consulta sobre diagnóstico electrotécnico..."
            class="flex-1 resize-none rounded-xl border border-dm-text-0/15 bg-dm-surface-1 px-3.5 py-2.5 text-sm text-dm-text-0 placeholder:text-dm-text-muted outline-none focus:border-dm-primary min-h-[42px] max-h-32 leading-relaxed transition-all"
            @input="ajustarAltura"
            @keydown="alKeyDown"
          />
          <button
            type="submit"
            data-test="btn-enviar-copilot"
            :disabled="!puedeEnviar"
            aria-label="Enviar mensaje"
            class="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-dm-primary text-dm-on-primary transition hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            @click="alEnviar"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"
              />
            </svg>
          </button>
        </form>
      </footer>
    </div>

    <!-- Modal de Configuración y Autoservicio MCP -->
    <ModalConectarMcp
      :abierto="modalMcpAbierto"
      :rol="props.rol"
      @cerrar="modalMcpAbierto = false"
    />
  </div>
</template>
