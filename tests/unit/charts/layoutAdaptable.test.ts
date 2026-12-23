import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import PowerChartUmbrales from '@/features/telemetria/components/PowerChartUmbrales.vue'
import { marcasEquiespaciadas } from '@/shared/charts/escalas'
import { crearLayoutGrafico } from '@/shared/charts/layout'
import { useLayoutAdaptable } from '@/shared/charts/useLayoutAdaptable'

describe('gráficos legibles en cualquier ancho', () => {
  afterEach(() => vi.unstubAllGlobals())

  function montar() {
    let avisar: (w: number, h: number) => void = () => undefined
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: (e: unknown[]) => void) {
          avisar = (width, height) => cb([{ contentRect: { width, height } }])
        }
        observe() {}
        disconnect() {}
      },
    )
    let layout!: ReturnType<typeof useLayoutAdaptable>
    mount(
      defineComponent(() => {
        const contenedor = ref<HTMLElement | null>(null)
        layout = useLayoutAdaptable({ ancho: 600, alto: 240, paddingLeft: 60 }, contenedor)
        return () => h('div', { ref: contenedor })
      }),
    )
    return { layout, avisar: (w: number, alto: number) => avisar(w, alto) }
  }

  it('el lienzo toma el tamaño real del contenedor: el texto no se estira ni se aplasta', async () => {
    const { layout, avisar } = montar()
    expect(layout.ancho).toBe(600)
    avisar(290, 256)
    await nextTick()
    expect([layout.ancho, layout.alto]).toEqual([290, 256])
    expect(layout.plotWidth).toBe(290 - 60 - layout.paddingRight)
  })

  it('un contenedor oculto (0 px) no rompe el trazado', async () => {
    const { layout, avisar } = montar()
    avisar(0, 0)
    await nextTick()
    expect(layout.ancho).toBe(600)
  })

  it('en un gráfico angosto no se enciman las etiquetas del eje X', () => {
    const meses = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`)
    const angosto = crearLayoutGrafico({ ancho: 290, paddingLeft: 55 })
    const marcas = marcasEquiespaciadas(meses, angosto, (m) => m)
    expect(marcas.length).toBeGreaterThan(1)
    for (let i = 1; i < marcas.length; i++) {
      expect(marcas[i]!.x - marcas[i - 1]!.x).toBeGreaterThanOrEqual(43)
    }
    expect(marcasEquiespaciadas(meses, crearLayoutGrafico(), (m) => m)).toHaveLength(12)
  })

  it('dos límites contratados cercanos no superponen sus rótulos', () => {
    const wrapper = mount(PowerChartUmbrales, {
      props: {
        xInicio: 0,
        xFin: 500,
        umbralFueraPuntaW: 1000,
        umbralPuntaW: 1000,
        calcularY: (v: number | null) => 200 - (v ?? 0) / 10,
        paddingTop: 20,
        plotHeight: 180,
      },
    })
    const [a, b] = wrapper.findAll('text').map((t) => Number(t.attributes('y')))
    expect(Math.abs(a! - b!)).toBeGreaterThanOrEqual(12)
  })
})
