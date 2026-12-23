<script setup lang="ts">
import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import type { DireccionDesplazamiento } from '@/features/telemetria/dominio/navegacionTemporal'
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import BaseCard from '@/shared/ui/BaseCard.vue'

defineProps<{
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
  /** El gráfico avisa que no entran datos solo si la cabecera no lo está diciendo ya. */
  avisarSinDatos: boolean
  detalleAbierto: boolean | null
}>()

const emit = defineEmits<{
  cambiarRango: [horas: number]
  desplazarVentana: [direccion: DireccionDesplazamiento]
  volverAhora: []
}>()
</script>

<template>
  <!-- 2. Última lectura instantánea (Ocupa 2 columnas en Desktop para mejor visibilidad) -->
  <div data-test="contenedor-latest-reading">
    <LatestReadingCard
      :instantanea="instantanea"
      :energia="energia"
      :fases-con-ti="fasesConTi"
      :detalle-abierto="detalleAbierto"
    />
  </div>

  <!-- 3. Gráfico de potencia activa (Ocupa las 3 columnas) -->
  <div data-test="contenedor-power-chart">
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
        :avisar-sin-datos="avisarSinDatos"
        @cambiar-rango="emit('cambiarRango', $event)"
        @desplazar-ventana="emit('desplazarVentana', $event)"
        @volver-ahora="emit('volverAhora')"
      />
    </BaseCard>
  </div>
</template>
