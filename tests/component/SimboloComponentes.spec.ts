import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SimboloAcometidaMT from '@/shared/ui/electrotecnia/SimboloAcometidaMT.vue'
import SimboloTrafo from '@/shared/ui/electrotecnia/SimboloTrafo.vue'

describe('features/telemetria/components/unifilar/simbolos', () => {
  it('SimboloAcometidaMT renderiza tension y emite click', async () => {
    const wrapper = mount(SimboloAcometidaMT, {
      props: { x: 0, y: 0, tensionV: 13200, frecuenciaHz: 50 },
    })
    expect(wrapper.text()).toContain('13.2 kV')
    expect(wrapper.text()).toContain('50 Hz')
    await wrapper.find('g').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('SimboloTrafo renderiza grupo Dyn11 y emite click', async () => {
    const wrapper = mount(SimboloTrafo, {
      props: {
        x: 0,
        y: 0,
        info: {
          tag: 'TR-01',
          potencia_kVA: 1000,
          tension_primaria_V: 13200,
          tension_secundaria_V: 400,
          grupo_conexion: 'Dyn11',
          ucc_porcentaje: 4,
          regimen_neutro: 'TN-S',
        },
      },
    })
    expect(wrapper.text()).toContain('TR-01')
    expect(wrapper.text()).toContain('Dyn11')
    expect(wrapper.text()).toContain('1000 kVA')
    await wrapper.find('g').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })
})
