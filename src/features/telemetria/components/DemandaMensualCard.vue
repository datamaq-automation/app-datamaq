<script setup lang="ts">
import { computed } from 'vue'

import { evaluarEstadoDemanda } from '@/features/telemetria/dominio/demandaPotencia'

const props = withDefaults(
  defineProps<{
    potenciaContratadaPuntaKw?: number | null
    potenciaContratadaFueraPuntaKw?: number | null
    potenciaAdquiridaPuntaEnCursoKw?: number | null
    potenciaAdquiridaFueraPuntaEnCursoKw?: number | null
    ultimaPotenciaAdquiridaPuntaKw?: number | null
    ultimaPotenciaAdquiridaFueraPuntaKw?: number | null
    cargando?: boolean
  }>(),
  {
    potenciaContratadaPuntaKw: null,
    potenciaContratadaFueraPuntaKw: null,
    potenciaAdquiridaPuntaEnCursoKw: null,
    potenciaAdquiridaFueraPuntaEnCursoKw: null,
    ultimaPotenciaAdquiridaPuntaKw: null,
    ultimaPotenciaAdquiridaFueraPuntaKw: null,
    cargando: false,
  },
)

const tieneConfiguracionDemanda = computed(
  () =>
    (props.potenciaContratadaPuntaKw != null && props.potenciaContratadaPuntaKw > 0) ||
    (props.potenciaContratadaFueraPuntaKw != null && props.potenciaContratadaFueraPuntaKw > 0) ||
    props.potenciaAdquiridaPuntaEnCursoKw != null ||
    props.potenciaAdquiridaFueraPuntaEnCursoKw != null,
)

const evaluacionPunta = computed(() =>
  evaluarEstadoDemanda(props.potenciaContratadaPuntaKw, props.potenciaAdquiridaPuntaEnCursoKw),
)

const evaluacionFueraPunta = computed(() =>
  evaluarEstadoDemanda(
    props.potenciaContratadaFueraPuntaKw,
    props.potenciaAdquiridaFueraPuntaEnCursoKw,
  ),
)

function formatearKw(valor: number | null | undefined): string {
  if (valor == null || !Number.isFinite(valor)) return '—'
  return `${valor.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} kW`
}

const franjas = computed(() => [
  {
    clave: 'punta',
    nombre: 'Punta (18 a 23 h)',
    contratada: props.potenciaContratadaPuntaKw,
    adquirida: props.potenciaAdquiridaPuntaEnCursoKw,
    ultima: props.ultimaPotenciaAdquiridaPuntaKw,
    evaluacion: evaluacionPunta.value,
  },
  {
    clave: 'fuera-punta',
    nombre: 'Fuera de punta',
    contratada: props.potenciaContratadaFueraPuntaKw,
    adquirida: props.potenciaAdquiridaFueraPuntaEnCursoKw,
    ultima: props.ultimaPotenciaAdquiridaFueraPuntaKw,
    evaluacion: evaluacionFueraPunta.value,
  },
])

const TONOS = {
  exceso: { texto: 'text-dm-danger', barra: 'bg-dm-danger' },
  advertencia: { texto: 'text-dm-warning', barra: 'bg-dm-warning' },
  normal: { texto: 'text-dm-text-muted', barra: 'bg-dm-success' },
} as const
const tono = (estado: string) => TONOS[estado as keyof typeof TONOS] ?? TONOS.normal
</script>

<template>
  <section
    data-test="tarjeta-demanda-mensual"
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 sm:p-5"
    :class="{ 'opacity-50 pointer-events-none': cargando }"
  >
    <h2 class="text-lg font-semibold text-dm-text-0">Demanda frente a la contratada</h2>
    <p
      class="mb-3 text-xs text-dm-text-muted"
      title="La facturación comercial se liquida sobre promedios cuarto-horarios según normas de distribución eléctrica"
    >
      Máximo de 15 minutos en el período de facturación en curso
    </p>

    <div v-if="!tieneConfiguracionDemanda" data-test="estado-sin-contratada" class="text-sm">
      <p class="font-semibold text-dm-text-0">Sin potencia contratada declarada</p>
      <p class="mt-1 text-xs text-dm-text-muted">
        No se registran límites convenidos en el contrato de suministro para este nodo ni facturas
        con potencias declaradas.
      </p>
    </div>

    <div v-else class="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
      <div v-for="franja in franjas" :key="franja.clave" :data-test="`franja-${franja.clave}`">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 class="text-sm text-dm-text-muted">{{ franja.nombre }}</h3>
          <span
            v-if="franja.evaluacion.porcentajeUso !== null"
            :data-test="
              franja.evaluacion.estado === 'exceso' ? `alerta-exceso-${franja.clave}` : undefined
            "
            class="text-xs font-semibold"
            :class="tono(franja.evaluacion.estado).texto"
          >
            <template v-if="franja.evaluacion.estado === 'exceso'"
              >Exceso (+{{ franja.evaluacion.excesoKw }} kW)</template
            >
            <template v-else
              >{{ franja.evaluacion.porcentajeUso.toLocaleString('es-AR') }} % del límite</template
            >
          </span>
        </div>
        <p class="text-sm text-dm-text-muted">
          <span
            :data-test="`adquirida-${franja.clave}`"
            class="text-xl font-bold tabular-nums text-dm-text-0"
            >{{ formatearKw(franja.adquirida) }}</span
          >
          de
          <span :data-test="`contratada-${franja.clave}`" class="tabular-nums">{{
            formatearKw(franja.contratada)
          }}</span>
        </p>
        <div
          v-if="franja.evaluacion.porcentajeUso !== null"
          class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-dm-surface-2"
        >
          <div
            class="h-full transition-all duration-300"
            :class="tono(franja.evaluacion.estado).barra"
            :style="{ width: `${Math.min(franja.evaluacion.porcentajeUso, 100)}%` }"
          ></div>
        </div>
        <p v-if="franja.ultima != null" class="mt-1 text-xs text-dm-text-muted">
          Última facturada:
          <span :data-test="`ultima-adquirida-${franja.clave}`">{{
            formatearKw(franja.ultima)
          }}</span>
        </p>
      </div>
    </div>
  </section>
</template>
