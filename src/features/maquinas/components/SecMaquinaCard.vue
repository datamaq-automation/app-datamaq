<script setup lang="ts">
import { computed } from 'vue'
import type { ConfianzaInferida } from '@/core/types/maquina'
import BadgeMaquinaInferida from '@/features/maquinas/components/BadgeMaquinaInferida.vue'

const props = withDefaults(
  defineProps<{
    maquinaNombre: string
    sec?: number | null
    unidadMedida?: string
    modoMedicion: 'DEDICADA_SECCIONAL' | 'AGREGADA_TGBT'
    energiaTotalKwh: number
    energiaProductivaKwh: number
    energiaNoProductivaKwh: number
    ratioDesperdicioPct: number
    regimenMotor?: 'APAGADO' | 'VACIO' | 'CARGA_PARCIAL' | 'PLENA_CARGA' | 'SOBRECARGA'
    detalleEstimacion?: string | null
    esInferida?: boolean
    confianzaInferida?: ConfianzaInferida
    textoInferida?: string
  }>(),
  {
    sec: null,
    unidadMedida: 'm',
    regimenMotor: 'CARGA_PARCIAL',
    detalleEstimacion: null,
    esInferida: false,
    confianzaInferida: 'alta',
    textoInferida: 'Nueva máquina detectada por telemetría',
  },
)

const emit = defineEmits<{
  (e: 'consultar-instructivo', instructivoId: string): void
}>()

const esModoDedicado = computed(() => props.modoMedicion === 'DEDICADA_SECCIONAL')
const secFormateado = computed(() => (props.sec !== null ? props.sec.toFixed(3) : '--'))
const esMarchaEnVacio = computed(() => props.regimenMotor === 'VACIO')
</script>

<template>
  <div
    data-test="card-sec-maquina"
    class="rounded-xl border border-dm-border bg-dm-surface p-4 shadow-sm transition-all hover:border-dm-border-hover"
  >
    <!-- Cabecera de Máquina y Modo de Medición -->
    <div class="flex items-start justify-between gap-3">
      <div>
        <h4 class="text-sm font-bold text-dm-text-0">{{ maquinaNombre }}</h4>
        <p class="text-xs text-dm-text-2">Consumo Específico de Energía (ISO 50006)</p>
        <div v-if="esInferida" class="mt-2">
          <BadgeMaquinaInferida :confianza="confianzaInferida" :texto="textoInferida" />
        </div>
      </div>

      <!-- Badge de Topología -->
      <span
        v-if="esModoDedicado"
        data-test="badge-modo-ccm"
        class="inline-flex items-center gap-1 rounded bg-dm-success/15 px-2.5 py-0.5 text-xs font-semibold text-dm-success"
      >
        <span>🟢</span>
        <span>Medición Directa (CCM)</span>
      </span>
      <span
        v-else
        data-test="badge-modo-tgbt"
        class="inline-flex items-center gap-1 rounded bg-dm-primary/15 px-2.5 py-0.5 text-xs font-semibold text-dm-primary"
      >
        <span>🔵</span>
        <span>Desagregación Asistida (TGBT)</span>
      </span>
    </div>

    <!-- Valor Principal del SEC -->
    <div class="mt-4 flex items-baseline gap-2">
      <span class="text-3xl font-extrabold text-dm-text-0" data-test="valor-sec">
        {{ secFormateado }}
      </span>
      <span class="text-sm font-semibold text-dm-text-2">kWh / {{ unidadMedida }}</span>
    </div>

    <!-- Barra de Desglose de Energía Productiva vs No Productiva -->
    <div class="mt-4 space-y-1.5">
      <div class="flex justify-between text-xs text-dm-text-1">
        <span
          >Productiva: <strong>{{ energiaProductivaKwh }} kWh</strong></span
        >
        <span>
          {{ esModoDedicado ? 'En Vacío' : 'Resto Planta' }}:
          <strong>{{ energiaNoProductivaKwh }} kWh ({{ ratioDesperdicioPct }}%)</strong>
        </span>
      </div>

      <div class="flex h-2.5 w-full overflow-hidden rounded-full bg-dm-border">
        <div
          class="bg-dm-success transition-all duration-300"
          :style="{ width: `${Math.max(0, 100 - ratioDesperdicioPct)}%` }"
          title="Energía Productiva"
        />
        <div
          class="bg-dm-warning transition-all duration-300"
          :style="{ width: `${Math.min(100, ratioDesperdicioPct)}%` }"
          title="Consumo No Productivo"
        />
      </div>
    </div>

    <!-- Alerta de Marcha en Vacío Prolongada (Toma de Conciencia Activa §7.3) -->
    <div
      v-if="esMarchaEnVacio"
      data-test="alerta-marcha-vacio"
      class="mt-3 flex items-center justify-between rounded-lg border border-dm-warning/40 bg-dm-warning/10 p-2.5 text-xs text-dm-warning"
    >
      <div class="flex items-center gap-2">
        <span>⚡</span>
        <span><strong>Marcha en Vacío:</strong> Pérdida reactiva sin trabajo útil.</span>
      </div>
      <button
        type="button"
        data-test="btn-abrir-instructivo-vacio"
        class="font-bold underline hover:text-white"
        @click="emit('consultar-instructivo', 'it-en-03')"
      >
        Ver IT-EN-03
      </button>
    </div>

    <!-- Detalle de Estimación si aplica -->
    <p v-if="detalleEstimacion" class="mt-3 text-[11px] text-dm-text-3 italic">
      ℹ️ {{ detalleEstimacion }}
    </p>
  </div>
</template>
