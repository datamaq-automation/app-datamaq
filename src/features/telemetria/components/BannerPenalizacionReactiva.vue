<script setup lang="ts">
import { computed } from 'vue'

import { formatearMonedaARS } from '@/shared/utils/format'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

export type DatosBannerPenalizacion = {
  requiere_compensacion?: boolean
  potencia_reactiva_a_compensar_kvar?: number | null
  banco_sugerido_kvar?: number | null
  banco_comercial_sugerido_kvar?: number | null
  penalizacion_estimada_ars?: number | null
  desbalance_tension_porcentaje?: number | null
  desbalance_corriente_porcentaje?: number | null
  estado_fp?: string | null
  estado_tension?: string | null
  motivo_abstencion?: string | null
  razon_no_recomendacion?: string | null
  pendiente_30_dias?: boolean
  fp_promedio?: number | null
  factor_potencia?: number | null
  periodo_dias?: number | null
  periodo_dias_analizado?: number | null
  dias_faltantes?: number | null
  sobrecompensacion_sostenida?: boolean
  planta_id?: string
  fecha_calculo?: string
}

const props = defineProps<{
  analitica: DatosBannerPenalizacion
}>()

const emit = defineEmits<{
  (e: 'cotizar'): void
}>()

const esFpOptimo = computed(() => {
  const razon = props.analitica.razon_no_recomendacion?.toLowerCase() ?? ''
  return (
    props.analitica.razon_no_recomendacion === 'FP superior a 0.95' ||
    razon.includes('0.95') ||
    razon.includes('fp superior') ||
    razon.includes('factor de potencia superior')
  )
})

const esPendiente30Dias = computed(() => {
  return !!props.analitica.pendiente_30_dias
})

const esSobrecompensacion = computed(() => {
  const razon = props.analitica.razon_no_recomendacion?.toLowerCase() ?? ''
  return (
    !!props.analitica.sobrecompensacion_sostenida ||
    razon.includes('sobrecompensación') ||
    razon.includes('sobrecompensacion') ||
    razon.includes('capacitivo')
  )
})

const tieneRazonNoRecomendacion = computed(() => {
  return !!props.analitica.razon_no_recomendacion
})

const mensajeFpOptimo = computed(() => {
  const fpVal = props.analitica.fp_promedio ?? props.analitica.factor_potencia
  const fpTexto = fpVal != null ? fpVal.toString() : 'X'
  return `Tu planta está bien compensada (FP=${fpTexto} > 0.95). Sin banco necesario.`
})

const mensajePendiente30Dias = computed(() => {
  const a = props.analitica
  const diasFaltantes =
    a.dias_faltantes ??
    (a.periodo_dias_analizado != null
      ? Math.max(0, 30 - a.periodo_dias_analizado)
      : a.periodo_dias != null && a.periodo_dias < 30
        ? Math.max(0, 30 - a.periodo_dias)
        : null)

  const diasTexto = diasFaltantes != null ? diasFaltantes.toString() : 'X'
  return `En evaluación (faltan ${diasTexto} días para 30 días)`
})

const mensajeSobrecompensacion = computed(() => {
  return (
    props.analitica.razon_no_recomendacion ??
    'Banco de capacitores sobredimensionado o con pasos encendidos en vacío.'
  )
})

const bancoSugerido = computed(() => {
  if (
    esFpOptimo.value ||
    esPendiente30Dias.value ||
    esSobrecompensacion.value ||
    tieneRazonNoRecomendacion.value
  ) {
    return null
  }
  return (
    props.analitica.banco_comercial_sugerido_kvar ?? props.analitica.banco_sugerido_kvar ?? null
  )
})

const mostrarBotonCotizar = computed(() => {
  return bancoSugerido.value !== null && bancoSugerido.value > 0
})

const contenedorClases = computed(() => {
  if (esFpOptimo.value) {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
  }
  if (esPendiente30Dias.value) {
    return 'border-sky-500/30 bg-sky-500/10 text-sky-300'
  }
  if (esSobrecompensacion.value) {
    return 'border-rose-500/30 bg-rose-500/10 text-rose-300'
  }
  return 'border-dm-warning/30 bg-dm-warning/10 text-dm-warning'
})
</script>

<template>
  <!-- Banner de Auditoría Financiera / Compensación Reactiva del Backend -->
  <div
    data-test="banner-penalizacion-reactiva"
    class="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 sm:p-4 text-xs sm:text-sm"
    :class="contenedorClases"
  >
    <!-- Estado 1: FP > 0.95 (Compensación óptima, sin penalización) -->
    <template v-if="esFpOptimo">
      <div class="flex items-center gap-2.5">
        <BaseIcono nombre="correcto" class="text-base sm:text-lg" />
        <div>
          <span class="font-bold text-emerald-200">Compensación Óptima:</span>
          <span class="ml-1 text-emerald-100">
            {{ mensajeFpOptimo }}
          </span>
        </div>
      </div>
    </template>

    <!-- Estado 2: Período de evaluación < 30 días en curso -->
    <template v-else-if="esPendiente30Dias">
      <div class="flex items-center gap-2.5">
        <BaseIcono nombre="reloj" class="text-base sm:text-lg" />
        <div>
          <span class="font-bold text-sky-200">Período de Evaluación:</span>
          <span class="ml-1 text-sky-100">
            {{ mensajePendiente30Dias }}
          </span>
        </div>
      </div>
    </template>

    <!-- Estado 3: Sobrecompensación reactiva sostenida -->
    <template v-else-if="esSobrecompensacion">
      <div class="flex items-center gap-2.5">
        <BaseIcono nombre="alerta" class="text-base sm:text-lg" />
        <div>
          <span class="font-bold text-rose-200">Sobrecompensación Reactiva Sostenida:</span>
          <span class="ml-1 text-rose-100">
            {{ mensajeSobrecompensacion }}
          </span>
        </div>
      </div>
    </template>

    <!-- Estado 4: Alerta estándar de penalización / auditoría financiera -->
    <template v-else>
      <div class="flex items-center gap-2.5">
        <BaseIcono nombre="alerta" class="text-base sm:text-lg" />
        <div>
          <span class="font-bold text-dm-warning"
            >Alerta de Penalización por Energía Reactiva:</span
          >
          <span
            v-if="
              analitica.penalizacion_estimada_ars !== null &&
              analitica.penalizacion_estimada_ars !== undefined
            "
            class="ml-1 text-dm-warning"
          >
            Penalización estimada en factura mensual de
            <strong class="font-mono text-dm-warning">
              {{ formatearMonedaARS(analitica.penalizacion_estimada_ars) }}
            </strong>
            / mes.
          </span>
          <span
            v-if="bancoSugerido !== null"
            class="block sm:inline sm:ml-1 text-[11px] text-dm-warning"
          >
            (Banco de capacitores sugerido: {{ bancoSugerido.toFixed(2) }} kVAr).
          </span>
        </div>
      </div>

      <button
        v-if="mostrarBotonCotizar"
        data-test="boton-cotizar-banco"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg bg-dm-warning/20 px-3 py-1.5 text-xs font-semibold text-dm-warning hover:bg-dm-warning/30 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
        @click="emit('cotizar')"
      >
        Cotizar banco
      </button>
    </template>
  </div>
</template>
