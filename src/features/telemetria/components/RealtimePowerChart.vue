<template>
  <div class="relative h-full w-full">
    <div ref="chartContainer" class="h-full w-full"></div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import uPlot from 'uplot'
import 'uplot/dist/uPlot.min.css'
import { useScadaStore } from '@/features/telemetria/stores/scadaStore'

const scadaStore = useScadaStore()
const chartContainer = ref<HTMLDivElement | null>(null)
let uplotInstance: uPlot | null = null

function initChart() {
  if (!chartContainer.value) return

  const rect = chartContainer.value.getBoundingClientRect()
  const width = rect.width || 600
  const height = rect.height || 300

  const opts: uPlot.Options = {
    width,
    height,
    title: 'Tendencia Potencia Realtime (uPlot SCADA Engine)',
    series: [
      {},
      {
        label: 'P (Watts)',
        stroke: '#3b82f6',
        width: 2,
      },
      {
        label: 'Q (VAR)',
        stroke: 'var(--color-dm-warning)',
        width: 2,
      },
      {
        label: 'S (VA)',
        stroke: '#8b5cf6',
        width: 2,
      },
    ],
    axes: [
      {
        stroke: '#94a3b8',
        grid: { stroke: 'rgba(148, 163, 184, 0.1)' },
      },
      {
        stroke: '#94a3b8',
        grid: { stroke: 'rgba(148, 163, 184, 0.1)' },
      },
    ],
  }

  const initialData = scadaStore.obtenerBuffer().getUPlotData()
  uplotInstance = new uPlot(opts, initialData, chartContainer.value)
}

watch(
  () => scadaStore.ultimoPulseTimestamp,
  () => {
    if (uplotInstance) {
      const data = scadaStore.obtenerBuffer().getUPlotData()
      uplotInstance.setData(data)
    }
  },
)

onMounted(() => {
  initChart()
})

onBeforeUnmount(() => {
  if (uplotInstance) {
    uplotInstance.destroy()
    uplotInstance = null
  }
})
</script>
