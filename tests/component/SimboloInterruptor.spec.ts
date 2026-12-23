import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SimboloInterruptor from '@/features/unifilar/components/SimboloInterruptor.vue'

describe('features/telemetria/components/unifilar/SimboloInterruptor', () => {
  it('renderiza interruptor cerrado con color rojo IEC y tag', () => {
    const wrapper = mount(SimboloInterruptor, {
      props: {
        x: 100,
        y: 100,
        estado: 'cerrado',
        tag: 'Q01',
        inA: 400,
      },
    })

    expect(wrapper.text()).toContain('Q01')
    expect(wrapper.text()).toContain('400A')
    expect(wrapper.html()).toContain('CERRADO (EN SERVICIO)')
    expect(wrapper.find('line[stroke="#ef4444"]').exists()).toBe(true)
  })

  it('renderiza interruptor abierto con color verde IEC', () => {
    const wrapper = mount(SimboloInterruptor, {
      props: {
        x: 100,
        y: 100,
        estado: 'abierto',
        tag: 'Q02',
      },
    })

    expect(wrapper.html()).toContain('ABIERTO (SEGURO)')
    expect(wrapper.find('line[stroke="#10b981"]').exists()).toBe(true)
  })

  it('renderiza interruptor disparado por falla con el color de advertencia', () => {
    const wrapper = mount(SimboloInterruptor, {
      props: {
        x: 100,
        y: 100,
        estado: 'trip',
        tag: 'Q03',
      },
    })

    expect(wrapper.html()).toContain('DISPARO (FALLA)')
    expect(wrapper.find('line[stroke="var(--color-dm-warning)"]').exists()).toBe(true)
  })

  it('emite evento click al hacer clic en el componente', async () => {
    const wrapper = mount(SimboloInterruptor, {
      props: { x: 0, y: 0, tag: 'Q0' },
    })

    await wrapper.find('g').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })
})
