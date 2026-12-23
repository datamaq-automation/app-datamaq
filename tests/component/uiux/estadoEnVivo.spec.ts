import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import DashboardCabeceraEstado from '@/features/telemetria/components/DashboardCabeceraEstado.vue'
import DispositivoLatestReading from '@/features/telemetria/components/DispositivoLatestReading.vue'
import EstadoDatos from '@/features/telemetria/components/EstadoDatos.vue'
import NavegacionVentanaTemporal from '@/features/telemetria/components/NavegacionVentanaTemporal.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import { formatearFecha } from '@/shared/utils/format'

const haceSegundos = (s: number) => new Date(Date.now() - s * 1000).toISOString()

describe('hora sin ambigüedad', () => {
  it('formatearFecha usa 24 horas: las 22:34 no se leen como 10:34', () => {
    const texto = formatearFecha(new Date(2026, 11, 22, 22, 34, 12).toISOString())
    expect(texto).toContain('22:34:12')
  })
})

describe('un solo indicador de estado', () => {
  afterEach(() => vi.useRealTimers())

  it.each([
    ['conectado', 5, 'En vivo'],
    ['conectado', 90, 'Actualizado'],
    ['conectado', 16 * 60, 'Sin datos nuevos'],
    ['conectando', 5, 'Reconectando'],
    ['desconectado', 5, 'Fuera de línea'],
  ] as const)('enlace %s y lectura de hace %i s: dice «%s» y su edad', (estado, s, texto) => {
    const wrapper = mount(EstadoDatos, { props: { estado, registradoEn: haceSegundos(s) } })
    expect(wrapper.get('[data-test="estado-datos"]').text()).toBe(texto)
    expect(wrapper.get('[data-test="edad-lectura"]').text()).toContain('hace')
    // La fecha exacta sigue disponible.
    expect(wrapper.get('[data-test="edad-lectura"]').attributes('title')).toContain(
      formatearFecha(haceSegundos(s)).slice(0, 10),
    )
  })

  // Los medidores informan cada 5 min: entre dos lecturas no hay nada que avisar.
  it.each([
    [30_000, 'En vivo', 'text-dm-success'],
    [30_001, 'Actualizado', 'text-dm-text-0'],
    [15 * 60_000, 'Actualizado', 'text-dm-text-0'],
    [15 * 60_000 + 1, 'Sin datos nuevos', 'text-dm-warning'],
  ])('con el enlace activo, una lectura de hace %i ms dice «%s»', (ms, texto, clase) => {
    vi.useFakeTimers({ now: new Date('2026-12-23T12:00:00Z') })
    const registradoEn = new Date(Date.now() - ms).toISOString()
    const wrapper = mount(EstadoDatos, { props: { estado: 'conectado', registradoEn } })
    const estado = wrapper.get('[data-test="estado-datos"]')
    expect(estado.text()).toBe(texto)
    expect(estado.classes()).toContain(clase)
  })

  it('sin ninguna lectura no afirma «En vivo»', () => {
    const wrapper = mount(EstadoDatos, { props: { estado: 'conectado', registradoEn: null } })
    expect(wrapper.get('[data-test="estado-datos"]').text()).toBe('Sin lecturas')
    expect(wrapper.find('[data-test="edad-lectura"]').exists()).toBe(false)
  })

  it('solo el estado se anuncia: la edad cambia cada segundo', () => {
    const wrapper = mount(EstadoDatos, {
      props: { estado: 'conectado', registradoEn: haceSegundos(5) },
    })
    expect(wrapper.get('[role="status"]').text()).toBe('En vivo')
  })

  it('ofrece reconectar solo con el enlace caído', async () => {
    const montar = (estado: 'conectando' | 'desconectado') =>
      mount(DashboardCabeceraEstado, {
        props: {
          titulo: 'Dashboard',
          estado,
          registradoEn: null,
          errorDispositivos: null,
          errorTelemetria: null,
        },
      })
    expect(montar('conectando').find('[data-test="boton-reconectar"]').exists()).toBe(false)
    const caido = montar('desconectado')
    await caido.get('[data-test="boton-reconectar"]').trigger('click')
    expect(caido.emitted('reconectar')).toHaveLength(1)
  })

  it('la lectura y el gráfico no repiten el estado', () => {
    const lectura = mount(DispositivoLatestReading, {
      props: { instantanea: { registrado_en: haceSegundos(90) } as never, fasesConTi: 'R' },
    })
    expect(lectura.text()).not.toMatch(/Obsoleto|hace/)
    const grafico = mount(PowerChart, {
      props: {
        lecturas: [
          {
            device_id: 'd1',
            registrado_en: haceSegundos(5),
            potencia_activa_total_W: 1000,
            fase_r: { net_active_power_W: 1000 },
            fase_s: { net_active_power_W: null },
            fase_t: { net_active_power_W: null },
            origen: 'vivo',
          },
        ] as never,
      },
    })
    expect(grafico.text()).not.toMatch(/en vivo/i)
  })

  it('el gráfico avisa que mira el pasado', () => {
    const montar = (hasta: Date | null) =>
      mount(NavegacionVentanaTemporal, { props: { hasta, rangoHoras: 8, datosDesde: null } })
    expect(montar(null).find('[data-test="indicador-modo"]').exists()).toBe(false)
    expect(montar(new Date()).get('[data-test="indicador-modo"]').text()).toContain('Histórico')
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
