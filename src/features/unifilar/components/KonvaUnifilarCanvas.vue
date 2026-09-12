<template>
  <div class="relative h-full w-full overflow-hidden rounded-lg bg-slate-950 p-4">
    <div ref="container" class="h-full w-full"></div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Konva from 'konva'
import type { AlimentadorUnifilar } from '@/features/unifilar/types/unifilar'

const props = defineProps<{
  alimentadores: AlimentadorUnifilar[]
}>()

const container = ref<HTMLDivElement | null>(null)
let stage: Konva.Stage | null = null
let layer: Konva.Layer | null = null
const nodeMap = new Map<string, { rect: Konva.Rect; text: Konva.Text }>()

function initKonva() {
  if (!container.value) return

  const width = container.value.offsetWidth || 800
  const height = container.value.offsetHeight || 500

  stage = new Konva.Stage({
    container: container.value,
    width,
    height,
  })

  layer = new Konva.Layer()
  stage.add(layer)

  // Dibujo imperativo estático y dinámico de nodos
  props.alimentadores.forEach((alim, idx) => {
    const x = 50 + idx * 180
    const y = 100

    const group = new Konva.Group({ x, y })

    const rect = new Konva.Rect({
      width: 140,
      height: 80,
      fill: alim.estado_interruptor === 'abierto' ? '#10b981' : '#ef4444',
      stroke: '#334155',
      strokeWidth: 2,
      cornerRadius: 6,
    })

    const text = new Konva.Text({
      text: `${alim.tag}\n${alim.destino}`,
      fontSize: 12,
      fontFamily: 'sans-serif',
      fill: '#ffffff',
      padding: 10,
      align: 'center',
    })

    group.add(rect)
    group.add(text)
    layer?.add(group)

    nodeMap.set(alim.id, { rect, text })
  })

  layer.draw()
}

watch(
  () => props.alimentadores,
  (nuevosAlimentadores) => {
    if (!layer) return
    nuevosAlimentadores.forEach((alim) => {
      const node = nodeMap.get(alim.id)
      if (node) {
        // Actualización imperativa directa sin reconciliación Virtual DOM
        const nuevoColor = alim.estado_interruptor === 'abierto' ? '#10b981' : '#ef4444'
        node.rect.fill(nuevoColor)
      }
    })
    layer.batchDraw()
  },
  { deep: true },
)

onMounted(() => {
  initKonva()
})

onBeforeUnmount(() => {
  if (stage) {
    stage.destroy()
    stage = null
  }
})
</script>
