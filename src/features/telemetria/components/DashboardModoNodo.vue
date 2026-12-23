<script setup lang="ts">
import type { NotificadorEstado } from '@/core/schemas/notificadorSchema'
import type { NodoResumen } from '@/core/types/plantaUnifilar'
import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import DemandaMensualCard from '@/features/telemetria/components/DemandaMensualCard.vue'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import TuyaNotificadorCard from '@/features/telemetria/components/TuyaNotificadorCard.vue'
import type { DireccionDesplazamiento } from '@/features/telemetria/dominio/navegacionTemporal'
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import BaseCard from '@/shared/ui/BaseCard.vue'

defineProps<{
  mostrarResumenYChart: boolean
  mostrarDemandaYTuya: boolean
  nodoSeleccionadoId: string
  nombreNodo: string
  resumenNodo: NodoResumen | null
  cargandoNodo: boolean
  errorNodo: string | null
  instantanea: LecturaInstantanea | null
  energia: AcumuladoEnergia | null
  fasesConTi: string | null
  tituloPotencia: string
  lecturasNodo: LecturaConOrigen[]
  rangoPotencia: number
  hastaPotencia: Date | null
  datosDesdeNodo: Date | null
  potenciaReferenciaNodo: number | null
  umbralPuntaNodo: number | null
  umbralFueraPuntaNodo: number | null
  esAcometidaMT: boolean
  tieneDemandaMensual: boolean
  tuyaHabilitado: boolean
  estadoTuya: NotificadorEstado | null
  cargandoTuya: boolean
  errorTuya: string | null
}>()

const emit = defineEmits<{
  cambiarRango: [horas: number]
  desplazarVentana: [direccion: DireccionDesplazamiento]
  volverAhora: []
}>()
</script>

<template>
  <div
    v-show="mostrarResumenYChart"
    data-test="contenedor-nodo-resumen"
    class="order-2 lg:order-2 lg:col-span-2 lg:min-h-[520px] flex min-h-0 flex-col"
  >
    <div class="flex-1 min-h-0 overflow-hidden">
      <LatestReadingCard
        modo="nodo"
        :nombre-nodo="nombreNodo"
        :resumen-nodo="resumenNodo"
        :cargando-nodo="cargandoNodo"
        :error-nodo="errorNodo"
        :instantanea="instantanea"
        :energia="energia"
        :fases-con-ti="fasesConTi"
      />
    </div>
  </div>
  <div
    v-show="mostrarResumenYChart"
    data-test="contenedor-power-chart"
    class="order-3 lg:order-3 lg:col-span-3"
  >
    <BaseCard :titulo="tituloPotencia">
      <PowerChart
        :lecturas="lecturasNodo"
        :rango-horas="rangoPotencia"
        :hasta="hastaPotencia"
        :datos-desde="datosDesdeNodo"
        :potencia-referencia-w="potenciaReferenciaNodo"
        :umbral-punta-w="umbralPuntaNodo"
        :umbral-fuera-punta-w="umbralFueraPuntaNodo"
        :incluir-umbrales-en-escala="esAcometidaMT"
        :identificador="`nodo_${nodoSeleccionadoId}`"
        sin-fases
        @cambiar-rango="emit('cambiarRango', $event)"
        @desplazar-ventana="emit('desplazarVentana', $event)"
        @volver-ahora="emit('volverAhora')"
      />
    </BaseCard>
  </div>

  <!-- 4. Control de Demanda Mensual Cuarto-Horaria (Punta vs. Fuera de Punta) -->
  <div
    v-if="tieneDemandaMensual"
    v-show="mostrarDemandaYTuya"
    data-test="contenedor-demanda-mensual"
    class="order-4 lg:order-4 lg:col-span-3"
  >
    <DemandaMensualCard
      :potencia-contratada-punta-kw="resumenNodo?.potencia_contratada_punta_kw"
      :potencia-contratada-fuera-punta-kw="resumenNodo?.potencia_contratada_fuera_punta_kw"
      :potencia-adquirida-punta-en-curso-kw="resumenNodo?.potencia_adquirida_punta_en_curso_kw"
      :potencia-adquirida-fuera-punta-en-curso-kw="
        resumenNodo?.potencia_adquirida_fuera_punta_en_curso_kw
      "
      :ultima-potencia-adquirida-punta-kw="resumenNodo?.ultima_potencia_adquirida_punta_kw"
      :ultima-potencia-adquirida-fuera-punta-kw="
        resumenNodo?.ultima_potencia_adquirida_fuera_punta_kw
      "
      :cargando="cargandoNodo"
    />
  </div>

  <!-- 5. Notificador Tuya de Potencia, detrás de VITE_FEATURE_TUYA_NOTIFICADOR (apagado por defecto, #97) -->
  <div
    v-if="tuyaHabilitado && estadoTuya"
    v-show="mostrarDemandaYTuya"
    data-test="contenedor-tuya-notificador"
    class="order-5 lg:order-5"
  >
    <TuyaNotificadorCard
      :estado="estadoTuya"
      :cargando="cargandoTuya"
      :error="errorTuya"
      @desconectar-carga="() => {}"
    />
  </div>
</template>
