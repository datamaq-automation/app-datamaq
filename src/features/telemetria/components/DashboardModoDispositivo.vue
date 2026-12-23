<script setup lang="ts">
import type { EstadoConexion } from '@/core/types/websocket'
import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import type { DireccionDesplazamiento } from '@/features/telemetria/dominio/navegacionTemporal'
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import BaseCard from '@/shared/ui/BaseCard.vue'

defineProps<{
  mostrarReading: boolean
  mostrarChart: boolean
  instantanea: LecturaInstantanea | null
  energia: AcumuladoEnergia | null
  fasesConTi: string | null
  tituloPotencia: string
  lecturas: LecturaConOrigen[]
  rangoPotencia: number
  cargandoInstantaneas?: boolean
  hastaPotencia: Date | null
  datosDesdeInstantaneas: Date | null
  errorInstantaneas?: string | null
  potenciaReferenciaInstantaneas?: number | null
  identificador: string | null
  estadoConexion?: EstadoConexion
}>()

const emit = defineEmits<{
  cambiarRango: [horas: number]
  desplazarVentana: [direccion: DireccionDesplazamiento]
  volverAhora: []
}>()
</script>

<template>
  <!-- 2. Última lectura instantánea (Ocupa 2 columnas en Desktop para mejor visibilidad) -->
  <div
    v-show="mostrarReading"
    data-test="contenedor-latest-reading"
    class="order-2 lg:order-2 lg:col-span-2 lg:min-h-[520px] flex min-h-0 flex-col"
  >
    <div class="flex-1 min-h-0 overflow-hidden">
      <LatestReadingCard :instantanea="instantanea" :energia="energia" :fases-con-ti="fasesConTi" />
    </div>
  </div>

  <!-- 3. Gráfico de potencia activa (Ocupa las 3 columnas) -->
  <div
    v-show="mostrarChart"
    data-test="contenedor-power-chart"
    class="order-3 lg:order-3 lg:col-span-3"
  >
    <BaseCard :titulo="tituloPotencia">
      <PowerChart
        :lecturas="lecturas"
        :rango-horas="rangoPotencia"
        :cargando="cargandoInstantaneas"
        :fases-con-ti="fasesConTi"
        :hasta="hastaPotencia"
        :datos-desde="datosDesdeInstantaneas"
        :error="errorInstantaneas"
        :potencia-referencia-w="potenciaReferenciaInstantaneas"
        :identificador="identificador"
        :estado-conexion="estadoConexion"
        @cambiar-rango="emit('cambiarRango', $event)"
        @desplazar-ventana="emit('desplazarVentana', $event)"
        @volver-ahora="emit('volverAhora')"
      />
    </BaseCard>
  </div>
</template>
