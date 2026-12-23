<script setup lang="ts">
import { computed } from 'vue'

import type { NodoResumen } from '@/core/types/plantaUnifilar'
import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import DispositivoLatestReading from '@/features/telemetria/components/DispositivoLatestReading.vue'
import NodoTelemetriaAgregada from '@/features/telemetria/components/NodoTelemetriaAgregada.vue'

const props = withDefaults(
  defineProps<{
    modo?: 'dispositivo' | 'nodo'
    instantanea?: LecturaInstantanea | null
    energia?: AcumuladoEnergia | null
    fasesConTi?: string | null
    nombreNodo?: string
    resumenNodo?: NodoResumen | null
    cargandoNodo?: boolean
    errorNodo?: string | null
    /** `null`: el detalle arranca abierto en un equipo y cerrado en la planta. */
    detalleAbierto?: boolean | null
  }>(),
  {
    modo: 'dispositivo',
    instantanea: null,
    energia: null,
    fasesConTi: null,
    nombreNodo: '',
    resumenNodo: null,
    cargandoNodo: false,
    errorNodo: null,
    detalleAbierto: null,
  },
)

const abrirDetalle = computed(() => props.detalleAbierto ?? props.modo === 'dispositivo')

// Un nodo que tiene solo 1 dispositivo debería renderizar como dispositivo completo
const debeRenderizarComoDispositivo = computed(
  () => props.modo === 'dispositivo' || (props.resumenNodo?.dispositivos_ids.length ?? 0) === 1,
)
</script>

<template>
  <DispositivoLatestReading
    v-if="debeRenderizarComoDispositivo"
    :instantanea="instantanea"
    :energia="energia"
    :fases-con-ti="fasesConTi"
    :resumen-nodo="resumenNodo"
    :clave-detalle="modo === 'nodo' ? 'fases-planta' : 'fases-equipo'"
    :detalle-abierto="abrirDetalle"
  />
  <NodoTelemetriaAgregada
    v-else
    :nombre-nodo="nombreNodo"
    :resumen-nodo="resumenNodo"
    :cargando-nodo="cargandoNodo"
    :error-nodo="errorNodo"
    :detalle-abierto="abrirDetalle"
  />
</template>
