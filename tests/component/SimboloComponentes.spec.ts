import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SimboloAcometidaMT from '@/features/telemetria/components/unifilar/SimboloAcometidaMT.vue'
import SimboloBarraColectora from '@/features/telemetria/components/unifilar/SimboloBarraColectora.vue'
import SimboloCapacitor from '@/features/telemetria/components/unifilar/SimboloCapacitor.vue'
import SimboloTrafo from '@/features/telemetria/components/unifilar/SimboloTrafo.vue'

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

  it('SimboloBarraColectora renderiza parámetros de barra y emite click', async () => {
    const wrapper = mount(SimboloBarraColectora, {
      props: {
        x: 0,
        y: 0,
        ancho: 800,
        info: {
          tag: 'TGBT-PPAL',
          tension_nominal_V: 380,
          corriente_barra_A: 1600,
          icw_kA: 50,
          frecuencia_hz: 50,
          fases: '3F + N + PE',
        },
      },
    })
    expect(wrapper.text()).toContain('BARRA PPAL. TGBT-PPAL')
    expect(wrapper.text()).toContain('In: 1600A')
    await wrapper.find('g').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('SimboloCapacitor renderiza potencia reactiva y reactancia de desintonía', async () => {
    const wrapper = mount(SimboloCapacitor, {
      props: {
        x: 0,
        y: 0,
        info: {
          tag: 'Q-CAP',
          potencia_kvar: 150,
          reactancia_desintonia_hz: 189,
          in_A: 216,
          estado_interruptor: 'cerrado',
        },
      },
    })
    expect(wrapper.text()).toContain('150 kVAr')
    expect(wrapper.text()).toContain('189 Hz')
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
