import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import NavegacionVentanaTemporal from '@/features/telemetria/components/NavegacionVentanaTemporal.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import DashboardCabeceraEstado from '@/features/telemetria/components/DashboardCabeceraEstado.vue'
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

  it('sin datos nuevos, el indicador lo dice', () => {
    const wrapper = mount(NavegacionVentanaTemporal, {
      props: { hasta: null, rangoHoras: 24, datosDesde: null, enVivoReal: false },
    })
    const indicador = wrapper.get('[data-test="indicador-modo"]').text()
    expect(indicador).not.toContain('En vivo')
    expect(indicador).toContain('Sin datos en vivo')
  })

  it('con el enlace caído se ocultan los dos avisos de «En vivo»', () => {
    const wrapper = mount(PowerChart, {
      props: { lecturas: [lectura] as never, estadoConexion: 'desconectado' },
    })
    expect(wrapper.find('[data-test="badge-en-vivo"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="indicador-modo"]').text()).not.toContain('En vivo')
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
