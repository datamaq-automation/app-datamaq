import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import NavegacionVentanaTemporal from '@/features/telemetria/components/NavegacionVentanaTemporal.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import DashboardCabeceraEstado from '@/features/telemetria/components/DashboardCabeceraEstado.vue'
import EstadoDatos from '@/features/telemetria/components/EstadoDatos.vue'
import DispositivoLatestReading from '@/features/telemetria/components/DispositivoLatestReading.vue'
import { formatearFecha } from '@/shared/utils/format'

describe('hora sin ambigüedad', () => {
  it('formatearFecha usa 24 horas: las 22:34 no se leen como 10:34', () => {
    const texto = formatearFecha(new Date(2026, 11, 22, 22, 34, 12).toISOString())
    expect(texto).toContain('22:34:12')
  })
})

describe('el gráfico no afirma «En vivo» cuando no lo está', () => {
  const lectura = {
    device_id: 'd1',
    registrado_en: new Date().toISOString(),
    potencia_activa_total_W: 1000,
    fase_r: { net_active_power_W: 1000 },
    fase_s: { net_active_power_W: null },
    fase_t: { net_active_power_W: null },
    origen: 'vivo',
  }

  it('el estado en vivo lo informa la cabecera; el gráfico solo avisa que mira el pasado', () => {
    const grafico = mount(PowerChart, { props: { lecturas: [lectura] as never } })
    expect(grafico.text()).not.toMatch(/en vivo/i)

    const montar = (hasta: Date | null) =>
      mount(NavegacionVentanaTemporal, { props: { hasta, rangoHoras: 24, datosDesde: null } })
    expect(montar(null).find('[data-test="indicador-modo"]').exists()).toBe(false)
    expect(montar(new Date()).get('[data-test="indicador-modo"]').text()).toContain('Histórico')
  })
})

describe('EstadoDatos', () => {
  it.each([
    ['conectado', 5, 'En vivo'],
    ['conectado', 90, 'Sin datos nuevos'],
    ['conectando', 5, 'Reconectando'],
    ['desconectado', 5, 'Fuera de línea'],
  ] as const)('enlace %s y lectura de hace %i s: dice «%s» y su edad', (estado, s, texto) => {
    const registradoEn = new Date(Date.now() - s * 1000).toISOString()
    const wrapper = mount(EstadoDatos, { props: { estado, registradoEn } })
    // Solo el estado se anuncia: la edad cambia cada segundo.
    expect(wrapper.get('[role="status"]').text()).toBe(texto)
    const edad = wrapper.get('[data-test="edad-lectura"]')
    expect(edad.text()).toContain('hace')
    expect(edad.attributes('title')).toContain('Última lectura')
  })

  it('sin ninguna lectura no afirma «En vivo»', () => {
    const wrapper = mount(EstadoDatos, { props: { estado: 'conectado', registradoEn: null } })
    expect(wrapper.get('[data-test="estado-datos"]').text()).toBe('Sin lecturas')
  })
})

describe('un solo aviso de enlace caído', () => {
  it('con el enlace caído la cabecera deja solo el botón: el estado lo informa el banner', () => {
    const wrapper = mount(DashboardCabeceraEstado, {
      props: {
        conectado: false,
        desconectado: true,
        errorDispositivos: null,
        errorTelemetria: null,
      },
    })
    expect(wrapper.find('[data-test="estado-conexion"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-test="boton-reconectar"]')).toHaveLength(1)
  })
})

describe('lectura monofásica', () => {
  it('no rotula 3Φ la potencia de un medidor con un solo TI', () => {
    const wrapper = mount(DispositivoLatestReading, {
      props: { instantanea: null, energia: null, fasesConTi: 'R' },
    })
    expect(wrapper.text()).toContain('Potencia activa')
    expect(wrapper.text()).not.toContain('3Φ')
  })
})
