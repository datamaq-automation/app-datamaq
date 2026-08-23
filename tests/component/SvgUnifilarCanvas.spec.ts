import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import SvgUnifilarCanvas from '@/features/telemetria/components/unifilar/SvgUnifilarCanvas.vue'
import { useUnifilarStore } from '@/features/telemetria/stores/unifilar'

describe('features/telemetria/components/unifilar/SvgUnifilarCanvas', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renderiza la topología eléctrica completa en SVG', () => {
    const store = useUnifilarStore()
    const wrapper = mount(SvgUnifilarCanvas, {
      props: {
        topologia: store.topologia,
        modo: 'potencia',
        nodoSeleccionadoId: null,
      },
    })

    expect(wrapper.find('[data-test="svg-unifilar-canvas"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Acometida Red Externa MT')
    expect(wrapper.text()).toContain('TR-01')
    expect(wrapper.text()).toContain('Dyn11')
    expect(wrapper.text()).toContain('1000 kVA')
    expect(wrapper.text()).toContain('TGBT-PPAL')
    expect(wrapper.text()).toContain('150 kVAr')
    expect(wrapper.text()).toContain('TS-PROD')
    expect(wrapper.text()).toContain('TS-COMP')
  })

  it('emite select-node al hacer clic en un elemento del diagrama', async () => {
    const store = useUnifilarStore()
    const wrapper = mount(SvgUnifilarCanvas, {
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    // Clic en transformador
    const trafoEl = wrapper.findComponent({ name: 'SimboloTrafo' })
    expect(trafoEl.exists()).toBe(true)
    await trafoEl.trigger('click')
    expect(wrapper.emitted('select-node')).toBeTruthy()
    expect(wrapper.emitted('select-node')?.[0]).toEqual(['trafo'])
  })
})
