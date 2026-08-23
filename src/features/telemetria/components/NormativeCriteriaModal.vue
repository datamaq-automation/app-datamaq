<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue'

const props = defineProps<{
  abierto: boolean
}>()

const emit = defineEmits<{
  (e: 'cerrar'): void
}>()

function manejarKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && props.abierto) {
    emit('cerrar')
  }
}

watch(
  () => props.abierto,
  (estaAbierto) => {
    if (estaAbierto) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
  },
)

onMounted(() => {
  window.addEventListener('keydown', manejarKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', manejarKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <div
    v-if="abierto"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-criterios-titulo"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    @keydown.esc="emit('cerrar')"
  >
    <!-- Backdrop con desenfoque -->
    <div
      data-test="modal-backdrop"
      class="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
      @click="emit('cerrar')"
    ></div>

    <!-- Contenedor del Modal -->
    <div
      class="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-dm-text-0/15 bg-dm-surface-0 p-5 sm:p-6 shadow-2xl overflow-hidden"
    >
      <!-- Cabecera -->
      <div class="flex items-center justify-between border-b border-dm-text-0/10 pb-4">
        <div class="flex items-center gap-2.5">
          <span class="text-xl">📚</span>
          <div>
            <h2 id="modal-criterios-titulo" class="text-lg font-bold text-dm-text-0 sm:text-xl">
              Criterios y Normativas Electrotécnicas
            </h2>
            <p class="text-xs text-dm-text-muted">
              Fundamentos normativos y umbrales de disparo aplicados en la plataforma DataMaq
            </p>
          </div>
        </div>

        <button
          data-test="btn-cerrar-modal"
          type="button"
          aria-label="Cerrar modal"
          class="rounded-lg p-1.5 text-dm-text-muted transition hover:bg-dm-surface-1 hover:text-dm-text-0 cursor-pointer"
          @click="emit('cerrar')"
        >
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <!-- Cuerpo / Grilla de Criterios -->
      <div class="flex flex-col gap-4 overflow-y-auto py-4 pr-1 text-xs sm:text-sm">
        <!-- 1. Factor de Potencia -->
        <div
          class="flex flex-col gap-2 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4"
        >
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-dm-primary">
              1. Factor de Potencia (FP / cos &phi;) — Regulación ENRE
            </h3>
            <span
              class="rounded-full bg-dm-primary/15 px-2 py-0.5 text-[11px] font-bold text-dm-primary"
            >
              Límite &ge; 0.95
            </span>
          </div>
          <p class="text-dm-text-muted">
            Según la reglamentación de suministro eléctrico (Resolución ENRE 184/2000 y
            actualizaciones), las instalaciones comerciales e industriales deben mantener un factor
            de potencia medio igual o superior a <strong>0.95</strong>. Valores inferiores generan
            recargos tarifarios automáticos por exceso de energía reactiva inductiva en la
            facturación de las distribuidoras (Edenor, Edesur, EPE, EPEC).
          </p>
        </div>

        <!-- 2. Tensión de Suministro -->
        <div
          class="flex flex-col gap-2 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4"
        >
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-dm-success">
              2. Tensión de Suministro — Banda Contractual ENRE
            </h3>
            <span
              class="rounded-full bg-dm-success/15 px-2 py-0.5 text-[11px] font-bold text-dm-success"
            >
              220 V &plusmn; 10%
            </span>
          </div>
          <p class="text-dm-text-muted">
            La tensión de fase nominal es de <strong>220 V</strong> (380 V trifásica). La tolerancia
            contractual admisible según el marco regulatorio es de &plusmn;10%:
          </p>
          <ul class="list-disc pl-5 text-dm-text-muted space-y-1">
            <li>
              <strong>Banda Normal (Verde):</strong> 198.0 V a 242.0 V (Operación reglamentaria).
            </li>
            <li>
              <strong>Advertencia (Amarillo):</strong> 190.0 V &ndash; 198.0 V (Subtensión) o 242.0
              V &ndash; 248.0 V (Sobretensión).
            </li>
            <li>
              <strong>Crítico (Rojo):</strong> &lt; 190.0 V o &gt; 248.0 V (Riesgo inminente de
              falla en equipamiento electrónico y motores).
            </li>
          </ul>
        </div>

        <!-- 3. Desbalance de Fases -->
        <div
          class="flex flex-col gap-2 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4"
        >
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-dm-warning">
              3. Desbalance de Fases (VUR) — NEMA MG-1 / IEC 61000
            </h3>
            <span
              class="rounded-full bg-dm-warning/15 px-2 py-0.5 text-[11px] font-bold text-dm-warning"
            >
              Máx. 2.0%
            </span>
          </div>
          <p class="text-dm-text-muted">
            La tasa de desbalance de tensiones (<em>Voltage Unbalance Rate</em>) no debe superar el
            <strong>2.0%</strong>. Un desbalance del 2% en tensiones induce entre un 12% y un 20% de
            asimetría en corrientes en motores de inducción por componentes de secuencia negativa,
            elevando drásticamente la temperatura interna de los devanados y reduciendo a la mitad
            la vida útil del aislamiento (Ley de Arrhenius). Desbalances superiores al
            <strong>3.0%</strong> exigen desclasificación obligatoria de potencia.
          </p>
        </div>

        <!-- 4. Código de Conductores -->
        <div
          class="flex flex-col gap-2 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4"
        >
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-dm-text-0">
              4. Código de Conductores — Norma IRAM 2183 / 2001
            </h3>
            <span
              class="rounded-full bg-dm-surface-2 px-2 py-0.5 text-[11px] font-bold text-dm-text-0"
            >
              Norma IRAM
            </span>
          </div>
          <p class="text-dm-text-muted">
            Identificación cromática normalizada de fases y conductores activos:
          </p>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <div
              class="flex items-center gap-2 rounded-lg border border-dm-fase-r/40 bg-dm-fase-r/10 p-2"
            >
              <span
                class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-dm-fase-r text-[10px] font-bold text-white"
                >R</span
              >
              <span class="text-xs font-semibold text-dm-text-0">Fase R (Marrón)</span>
            </div>
            <div
              class="flex items-center gap-2 rounded-lg border border-neutral-600 bg-neutral-900/60 p-2"
            >
              <span
                class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-neutral-800 border border-neutral-600 text-[10px] font-bold text-white"
                >S</span
              >
              <span class="text-xs font-semibold text-neutral-200">Fase S (Negro)</span>
            </div>
            <div
              class="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-2"
            >
              <span
                class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white"
                >T</span
              >
              <span class="text-xs font-semibold text-red-400">Fase T (Rojo)</span>
            </div>
            <div
              class="flex items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-500/10 p-2"
            >
              <span
                class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-500 text-[10px] font-bold text-white"
                >N</span
              >
              <span class="text-xs font-semibold text-sky-400">Neutro (Celeste)</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Pie del Modal -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 border-t border-dm-text-0/10 pt-4"
      >
        <a
          data-test="link-web-normativas"
          href="https://datamaq.com.ar/normativas"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-dm-primary hover:underline"
        >
          <span>Ver guía completa y calculadora de multas en datamaq.com.ar</span>
          <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        </a>

        <button
          type="button"
          class="rounded-lg bg-dm-surface-2 px-4 py-2 text-xs font-bold text-dm-text-0 transition hover:bg-dm-surface-3 cursor-pointer"
          @click="emit('cerrar')"
        >
          Entendido / Cerrar
        </button>
      </div>
    </div>
  </div>
</template>
