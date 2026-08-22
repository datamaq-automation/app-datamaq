import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import { acumuladoEnergia, lecturaInstantanea } from '../fixtures'

describe('features/telemetria/components/LatestReadingCard', () => {
  it('muestra placeholders con datos nulos y no muestra bloque superior de KPIs', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: null, energia: null },
    })
    expect(wrapper.find('[data-test="potencia"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="factor"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="energia"]').exists()).toBe(false)

    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="fecha-lectura"]').text()).toBe('—')
  })

  it('formatea valores presentes incluyendo potencias por fase, Neutro estimado y Standby', () => {
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaInstantanea,
        energia: acumuladoEnergia,
        fasesConTi: 'R,S,T',
      },
    })
    expect(wrapper.get('[data-test="fecha-lectura"]').text()).not.toBe('—')
    expect(wrapper.get('[data-test="fecha-lectura"]').text().length).toBeGreaterThan(5)

    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('223.4 V')
    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('222.1 V')
    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('223.9 V')
    expect(wrapper.get('[data-test="tension-N"]').text()).toBe('—')

    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('1.20 A')
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('1.10 A')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('1.30 A')
    expect(wrapper.get('[data-test="corriente-N"]').text()).toBe('45.20 A')

    expect(wrapper.get('[data-test="potencia-activa-R"]').text()).toBe('250.0 W')
    expect(wrapper.get('[data-test="potencia-activa-S"]').text()).toBe('245.0 W')
    expect(wrapper.get('[data-test="potencia-activa-T"]').text()).toBe('260.0 W')
    expect(wrapper.get('[data-test="potencia-activa-N"]').text()).toBe('—')

    expect(wrapper.get('[data-test="potencia-reactiva-R"]').text()).toBe('30.0 VAR')
    expect(wrapper.get('[data-test="potencia-reactiva-S"]').text()).toBe('28.0 VAR')
    expect(wrapper.get('[data-test="potencia-reactiva-T"]').text()).toBe('32.0 VAR')
    expect(wrapper.get('[data-test="potencia-reactiva-N"]').text()).toBe('—')

    // Badge de neutro estimado
    expect(wrapper.find('[data-test="badge-estimado-N"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-estimado-N"]').text()).toBe('Est.')

    // Como las corrientes de prueba son < 3A con tensión > 180V, se activa el badge de standby
    expect(wrapper.find('[data-test="badge-standby-R"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-standby-R"]').text()).toBe('Standby')
  })

  it('muestra badge Sin TI y oculta corriente y potencias residuales cuando la fase no tiene TI (ej. 2-TI "S,T")', () => {
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaInstantanea,
        energia: acumuladoEnergia,
        fasesConTi: 'S,T',
      },
    })
    // Tensión sigue presente
    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('223.4 V')
    // Corriente y potencias de R se muestran como '—' con badge Sin TI
    expect(wrapper.get('[data-test="corriente-R"]').text()).toContain('—')
    expect(wrapper.find('[data-test="badge-sinti-R"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-sinti-R"]').text()).toBe('Sin TI')
    expect(wrapper.get('[data-test="potencia-activa-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-R"]').text()).toBe('—')

    // Fases S y T con TI muestran amperaje y potencias normales
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('1.10 A')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('1.30 A')
    expect(wrapper.get('[data-test="potencia-activa-S"]').text()).toBe('245.0 W')
    expect(wrapper.get('[data-test="potencia-reactiva-S"]').text()).toBe('28.0 VAR')
    expect(wrapper.get('[data-test="potencia-activa-T"]').text()).toBe('260.0 W')
    expect(wrapper.get('[data-test="potencia-reactiva-T"]').text()).toBe('32.0 VAR')
  })
})
