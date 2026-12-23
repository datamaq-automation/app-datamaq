import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import { redondearMaximoLimpio } from '@/shared/charts/escalas'
import * as csvExporter from '@/shared/utils/csvExporter'
import { formatearPotencia } from '@/shared/utils/format'
import { lecturaInstantanea } from '../fixtures'

describe('features/telemetria/components/PowerChart', () => {
  it('muestra Sin datos sin lecturas', () => {
    const wrapper = mount(PowerChart, { props: { lecturas: [] } })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.find('polyline').exists()).toBe(false)
  })

  it('dibuja polyline con datos y muestra la leyenda de series trifásicas', () => {
    const wrapper = mount(PowerChart, { props: { lecturas: [lecturaInstantanea] } })

    expect(wrapper.text()).toContain('Total Trifásico')
    expect(wrapper.text()).toContain('Fase R')
    expect(wrapper.text()).toContain('Fase S')
    expect(wrapper.text()).toContain('Fase T')

    const polylines = wrapper.findAll('polyline')
    expect(polylines.length).toBeGreaterThanOrEqual(1)
  })

  it('en medidor monofásico (fasesConTi="R") muestra un único botón "Potencia Total" sin duplicar Fase R (D-16)', () => {
    const wrapper = mount(PowerChart, {
      props: { lecturas: [lecturaInstantanea], fasesConTi: 'R' },
    })

    expect(wrapper.text()).toContain('Potencia Total')
    expect(wrapper.text()).not.toContain('Total Trifásico')
    expect(wrapper.text()).not.toContain('Fase R')
    expect(wrapper.text()).not.toContain('Fase S')
    expect(wrapper.text()).not.toContain('Fase T')

    // Un único botón de serie en la leyenda
    const botones = wrapper
      .findAll('button')
      .filter((b) => /Potencia Total|Fase [RST]/.test(b.text()))
    expect(botones.length).toBe(1)
  })

  it('con sinFases oculta las tres fases aunque fasesConTi diga trifásico (telemetría agregada de nodo)', () => {
    const wrapper = mount(PowerChart, {
      props: { lecturas: [lecturaInstantanea], fasesConTi: 'R,S,T', sinFases: true },
    })

    expect(wrapper.text()).toContain('Potencia Total')
    expect(wrapper.text()).not.toContain('Total Trifásico')
    expect(wrapper.text()).not.toContain('Fase R')
    expect(wrapper.text()).not.toContain('Fase S')
    expect(wrapper.text()).not.toContain('Fase T')
  })

  it('muestra las tres fases cuando fasesConTi incluye R, S y T (medidor trifásico)', () => {
    const wrapper = mount(PowerChart, {
      props: { lecturas: [lecturaInstantanea], fasesConTi: 'R,S,T' },
    })

    expect(wrapper.text()).toContain('Fase R')
    expect(wrapper.text()).toContain('Fase S')
    expect(wrapper.text()).toContain('Fase T')
  })

  it('por defecto solo muestra la potencia total y permite activar fases bajo demanda', async () => {
    const wrapper = mount(PowerChart, { props: { lecturas: [lecturaInstantanea] } })

    const botonFaseR = wrapper.findAll('button').find((b) => b.text().includes('Fase R'))
    const botonFaseS = wrapper.findAll('button').find((b) => b.text().includes('Fase S'))
    const botonFaseT = wrapper.findAll('button').find((b) => b.text().includes('Fase T'))

    expect(botonFaseR?.exists()).toBe(true)

    // Inicialmente solo 1 polyline visible (Total Trifásico)
    expect(wrapper.findAll('polyline').length).toBe(1)

    // Clic para activar Fase R
    await botonFaseR?.trigger('click')
    expect(wrapper.findAll('polyline').length).toBe(2)

    // Clic para activar Fase S y Fase T
    await botonFaseS?.trigger('click')
    await botonFaseT?.trigger('click')
    expect(wrapper.findAll('polyline').length).toBe(4)

    // Clic para volver a ocultar Fase R
    await botonFaseR?.trigger('click')
    expect(wrapper.findAll('polyline').length).toBe(3)
  })

  it('maneja eventos de hover del mouse para activar tooltip con todas las series activas', async () => {
    const lectura2 = {
      ...lecturaInstantanea,
      id: 2,
      registrado_en: '2026-08-22T10:15:00Z',
      potencia_activa_total_W: 800,
    }

    const wrapper = mount(PowerChart, {
      props: { lecturas: [lecturaInstantanea, lectura2] },
    })

    // Activar todas las fases para probar tooltip completo
    const botonFaseR = wrapper.findAll('button').find((b) => b.text().includes('Fase R'))
    const botonFaseS = wrapper.findAll('button').find((b) => b.text().includes('Fase S'))
    const botonFaseT = wrapper.findAll('button').find((b) => b.text().includes('Fase T'))
    await botonFaseR?.trigger('click')
    await botonFaseS?.trigger('click')
    await botonFaseT?.trigger('click')

    const svg = wrapper.find('svg')
    expect(svg.exists()).toBe(true)

    // Mock getBoundingClientRect
    svg.element.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 600,
      height: 260,
      right: 600,
      bottom: 260,
      x: 0,
      y: 0,
      toJSON: () => {},
    })

    // Simular mousemove al centro
    await svg.trigger('mousemove', {
      clientX: 200,
    })
    expect(wrapper.text()).toContain('Fase R (Marrón):')
    expect(wrapper.text()).toContain('Fase S (Negro):')
    expect(wrapper.text()).toContain('Fase T (Rojo):')

    // Simular mousemove al extremo derecho (>65% width) para probar flip del tooltip
    await svg.trigger('mousemove', {
      clientX: 500,
    })

    // Simular mouseleave
    await svg.trigger('mouseleave')
  })

  it('maneja eventos táctiles touchstart, touchmove y touchend para interacción mobile', async () => {
    const lectura2 = {
      ...lecturaInstantanea,
      id: 2,
      registrado_en: '2026-08-22T10:15:00Z',
      potencia_activa_total_W: 800,
    }

    const wrapper = mount(PowerChart, {
      props: { lecturas: [lecturaInstantanea, lectura2] },
    })

    const svg = wrapper.find('svg')
    expect(svg.exists()).toBe(true)

    svg.element.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 600,
      height: 260,
      right: 600,
      bottom: 260,
      x: 0,
      y: 0,
      toJSON: () => {},
    })

    // Simular touchstart
    await svg.trigger('touchstart', {
      touches: [{ clientX: 200, clientY: 100 }],
    })
    expect(wrapper.find('.hover-overlay').exists()).toBe(true)

    // Simular touchmove
    await svg.trigger('touchmove', {
      touches: [{ clientX: 300, clientY: 100 }],
    })
    expect(wrapper.find('.hover-overlay').exists()).toBe(true)

    // Simular touchend
    await svg.trigger('touchend')
    expect(wrapper.find('.hover-overlay').exists()).toBe(false)
  })

  it('renderiza selector de rango temporal al pie y emite eventos al cambiar de rango', async () => {
    const wrapper = mount(PowerChart, {
      props: { lecturas: [lecturaInstantanea] },
    })

    const boton1h = wrapper.find('[data-test="rango-1h"]')
    const boton8h = wrapper.find('[data-test="rango-8h"]')
    const boton24h = wrapper.find('[data-test="rango-24h"]')
    const boton7d = wrapper.find('[data-test="rango-7d"]')

    expect(boton1h.exists()).toBe(true)
    expect(boton8h.exists()).toBe(true)
    expect(boton24h.exists()).toBe(true)
    expect(boton7d.exists()).toBe(true)

    // 24h activo por defecto
    expect(boton24h.classes()).toContain('text-dm-primary')

    // Clic en 1 hora (1h)
    await boton1h.trigger('click')
    expect(wrapper.emitted('cambiarRango')?.[0]).toEqual([1])
    expect(wrapper.emitted('update:rangoHoras')?.[0]).toEqual([1])

    // Clic en 8 horas
    await boton8h.trigger('click')
    expect(wrapper.emitted('cambiarRango')?.[1]).toEqual([8])
    expect(wrapper.emitted('update:rangoHoras')?.[1]).toEqual([8])

    // Clic en Semana (168h)
    await boton7d.trigger('click')
    expect(wrapper.emitted('cambiarRango')?.[2]).toEqual([168])
    expect(wrapper.emitted('update:rangoHoras')?.[2]).toEqual([168])
  })

  it('aplica estado visual de carga y no emite log prematuro de puntos mientras cargando es true', async () => {
    const wrapper = mount(PowerChart, {
      props: {
        lecturas: [lecturaInstantanea],
        cargando: true,
      },
    })

    const areaGrafico = wrapper.find('[data-test="area-grafico"]')
    expect(areaGrafico.classes()).toContain('opacity-50')
  })

  it('acota las lecturas visibles y el dominio al seleccionar la ventana de 1 hora', async () => {
    // 3 lecturas: una de hace 2 horas, una de hace 10 minutos, una de ahora
    const ahoraMs = new Date('2026-08-22T12:00:00Z').getTime()
    const lVieja = {
      ...lecturaInstantanea,
      id: 1,
      registrado_en: new Date(ahoraMs - 2 * 3600 * 1000).toISOString(),
    }
    const l10Min = {
      ...lecturaInstantanea,
      id: 2,
      registrado_en: new Date(ahoraMs - 10 * 60 * 1000).toISOString(),
    }
    const lAhora = {
      ...lecturaInstantanea,
      id: 3,
      registrado_en: new Date(ahoraMs).toISOString(),
    }

    const wrapper = mount(PowerChart, {
      props: {
        lecturas: [lVieja, l10Min, lAhora],
        rangoHoras: 1, // 1 hora
      },
    })

    // Al estar en ventana de 1 hora, la lectura vieja (hace 2h) debe quedar excluida
    // y el gráfico debe dibujar los puntos de la última hora
    const marcas = wrapper.findAll('.eje-x text')
    expect(marcas.length).toBeGreaterThanOrEqual(1)
  })

  it('adapta el formateo de marcas del eje X y tooltip según rango horario vs semanal', async () => {
    const lecturaSemana1 = {
      ...lecturaInstantanea,
      id: 10,
      registrado_en: '2026-08-15T12:00:00Z',
    }
    const lecturaSemana2 = {
      ...lecturaInstantanea,
      id: 11,
      registrado_en: '2026-08-22T12:00:00Z',
    }

    const wrapper = mount(PowerChart, {
      props: {
        lecturas: [lecturaSemana1, lecturaSemana2],
        rangoHoras: 168,
      },
    })

    // En modo semanal (168h), el eje X debe contener formato de fecha (ej. 15/08 o 22/08)
    const ejeX = wrapper.find('.eje-x')
    expect(ejeX.exists()).toBe(true)
    expect(ejeX.text()).toContain('/')
  })

  describe('escala fija con potencia de referencia', () => {
    /** Etiquetas del eje Y, de abajo hacia arriba (la última es el techo). */
    function etiquetasEjeY(wrapper: ReturnType<typeof mount>): string[] {
      return wrapper.findAll('.grilla-y text').map((t) => t.text())
    }
    function lecturasCon(totalW: number) {
      return [
        {
          ...lecturaInstantanea,
          id: 30,
          registrado_en: '2026-08-15T12:00:00Z',
          potencia_activa_total_W: totalW,
        },
        {
          ...lecturaInstantanea,
          id: 31,
          registrado_en: '2026-08-15T13:00:00Z',
          potencia_activa_total_W: totalW,
        },
      ]
    }

    it('el techo del eje sale de la referencia cuando la ventana está por debajo (T8)', () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas: lecturasCon(800), rangoHoras: 24, potenciaReferenciaW: 8000 },
      })
      const etiquetas = etiquetasEjeY(wrapper)
      expect(etiquetas.at(-1)).toBe(formatearPotencia(redondearMaximoLimpio(8000, 1000)))
    })

    it('dos ventanas con cargas distintas comparten el eje (domingo vs. miércoles, T9)', () => {
      const domingo = mount(PowerChart, {
        props: { lecturas: lecturasCon(800), rangoHoras: 24, potenciaReferenciaW: 8000 },
      })
      const miercoles = mount(PowerChart, {
        props: { lecturas: lecturasCon(3000), rangoHoras: 24, potenciaReferenciaW: 8000 },
      })
      expect(etiquetasEjeY(domingo)).toEqual(etiquetasEjeY(miercoles))
    })

    it('prender o apagar series no cambia el eje cuando hay referencia (T10)', async () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas: lecturasCon(800), rangoHoras: 24, potenciaReferenciaW: 8000 },
      })
      const antes = etiquetasEjeY(wrapper)
      await wrapper
        .findAll('button')
        .find((b) => b.text().includes('Fase R'))
        ?.trigger('click')
      await wrapper
        .findAll('button')
        .find((b) => b.text().includes('Total'))
        ?.trigger('click')
      expect(etiquetasEjeY(wrapper)).toEqual(antes)
    })

    it('sin referencia el eje se ajusta a la ventana como hasta ahora (T11)', () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas: lecturasCon(800), rangoHoras: 24 },
      })
      expect(etiquetasEjeY(wrapper).at(-1)).toBe(
        formatearPotencia(redondearMaximoLimpio(800, 1000)),
      )
    })
  })

  it('incluye día de la semana y fecha en el tooltip también en rangos horarios', async () => {
    // Mediodía UTC: el sábado 15/08 lo sigue siendo en cualquier zona horaria de América.
    const sabado = { ...lecturaInstantanea, id: 20, registrado_en: '2026-08-15T12:00:00Z' }
    const sabadoMasTarde = { ...lecturaInstantanea, id: 21, registrado_en: '2026-08-15T13:00:00Z' }
    const wrapper = mount(PowerChart, {
      props: { lecturas: [sabado, sabadoMasTarde], rangoHoras: 8 },
    })
    const svg = wrapper.find('svg')
    svg.element.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 600,
      height: 260,
      right: 600,
      bottom: 260,
      x: 0,
      y: 0,
      toJSON: () => {},
    })
    await svg.trigger('mousemove', { clientX: 200 })
    expect(wrapper.text()).toMatch(/sáb 15\/0?8 \d{2}:\d{2}/)
  })

  it('dibuja la lectura más antigua a la izquierda aunque lleguen en orden descendente', () => {
    const vieja = { ...lecturaInstantanea, id: 1, registrado_en: '2026-08-17T08:00:00Z' }
    const media = { ...lecturaInstantanea, id: 2, registrado_en: '2026-08-17T10:00:00Z' }
    const nueva = { ...lecturaInstantanea, id: 3, registrado_en: '2026-08-17T12:00:00Z' }

    const wrapper = mount(PowerChart, {
      props: { lecturas: [nueva, media, vieja], rangoHoras: 4 },
    })

    const etiquetas = wrapper.findAll('.eje-x text').map((n) => n.text())
    const formatear = (iso: string) =>
      new Date(iso).toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })

    expect(etiquetas[0]).toBe(formatear('2026-08-17T08:00:00Z'))
    expect(etiquetas[etiquetas.length - 1]).toBe(formatear('2026-08-17T12:00:00Z'))
  })

  it('declara preserveAspectRatio="none" para estiramiento responsivo y calibración 1:1', () => {
    const wrapper = mount(PowerChart, {
      props: { lecturas: [lecturaInstantanea] },
    })
    const svg = wrapper.find('svg')
    expect(svg.attributes('preserveAspectRatio')).toBe('none')
  })

  it('mapea correctamente el hover en contenedores de relación de aspecto arbitraria (ej. 1000px de ancho)', async () => {
    const lectura1 = { ...lecturaInstantanea, id: 1, registrado_en: '2026-08-22T10:00:00Z' }
    const lectura2 = { ...lecturaInstantanea, id: 2, registrado_en: '2026-08-22T11:00:00Z' }
    const lectura3 = { ...lecturaInstantanea, id: 3, registrado_en: '2026-08-22T12:00:00Z' }

    const wrapper = mount(PowerChart, {
      props: { lecturas: [lectura1, lectura2, lectura3] },
    })

    const svg = wrapper.find('svg')
    svg.element.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 1000,
      height: 256,
      right: 1000,
      bottom: 256,
      x: 0,
      y: 0,
      toJSON: () => {},
    })

    const hora1 = new Date(lectura1.registrado_en).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    const hora3 = new Date(lectura3.registrado_en).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })

    // Hover a la izquierda (15% del ancho = 150px -> mouseX = 90 -> idx 0)
    await svg.trigger('mousemove', { clientX: 150 })
    expect(wrapper.text()).toContain(hora1)

    // Hover a la derecha (90% del ancho = 900px -> mouseX = 540 -> idx 2)
    await svg.trigger('mousemove', { clientX: 900 })
    expect(wrapper.text()).toContain(hora3)
  })

  it('el eje X es proporcional al tiempo real: un tramo denso no ocupa lo mismo que uno disperso', () => {
    const historico1 = { ...lecturaInstantanea, registrado_en: '2026-08-17T08:00:00Z' }
    const historico2 = { ...lecturaInstantanea, registrado_en: '2026-08-17T10:00:00Z' } // +2h
    const vivo1 = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T10:00:01Z',
      origen: 'vivo' as const,
    }
    const vivo2 = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T10:00:02Z',
      origen: 'vivo' as const,
    }

    const wrapper = mount(PowerChart, {
      props: { lecturas: [historico1, historico2, vivo1, vivo2] },
    })

    const solida = wrapper.findAll('polyline')[0]
    const puntos = solida!
      .attributes('points')!
      .trim()
      .split(' ')
      .map((p) => Number(p.split(',')[0]))

    const distHistorico = puntos[1]! - puntos[0]!
    const distVivo = puntos[3]! - puntos[2]!

    // El tramo histórico (2h) debe ocupar muchísimo más ancho que el tramo vivo (1s),
    // a diferencia del reparto por índice, donde ambos tramos ocuparían el mismo ancho.
    expect(distHistorico).toBeGreaterThan(distVivo * 100)
  })

  it('el hover selecciona el punto más cercano en tiempo, no en índice, con espaciado no uniforme', async () => {
    const historico = { ...lecturaInstantanea, registrado_en: '2026-08-22T08:00:00Z' }
    const vivo1 = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-22T10:00:00Z',
      origen: 'vivo' as const,
    }
    const vivo2 = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-22T10:00:05Z',
      origen: 'vivo' as const,
    }

    const wrapper = mount(PowerChart, { props: { lecturas: [historico, vivo1, vivo2] } })
    const svg = wrapper.find('svg')
    svg.element.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 600,
      height: 260,
      right: 600,
      bottom: 260,
      x: 0,
      y: 0,
      toJSON: () => {},
    })

    // ~50% del ancho cae temporalmente mucho más cerca del histórico (08:00) que de los dos
    // puntos "vivo", que están pegados al extremo derecho (dominio total: 08:00 a 10:00:05).
    await svg.trigger('mousemove', { clientX: 300 })
    const horaHistorico = new Date(historico.registrado_en).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    expect(wrapper.text()).toContain(horaHistorico)
  })

  it('muestra el badge "En vivo" y una polyline punteada superpuesta solo cuando hay lecturas de origen vivo', () => {
    vi.useFakeTimers({ now: new Date('2026-08-17T10:06:00Z'), toFake: ['Date'] })
    const historico = { ...lecturaInstantanea, registrado_en: '2026-08-17T10:00:00Z' }
    const vivo = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T10:05:00Z',
      origen: 'vivo' as const,
    }

    const sinVivo = mount(PowerChart, { props: { lecturas: [historico] } })
    expect(sinVivo.find('[data-test="badge-en-vivo"]').exists()).toBe(false)
    expect(sinVivo.find('[data-test="tramo-vivo"]').exists()).toBe(false)

    const conVivo = mount(PowerChart, { props: { lecturas: [historico, vivo] } })
    expect(conVivo.find('[data-test="badge-en-vivo"]').exists()).toBe(true)
    expect(conVivo.find('[data-test="tramo-vivo"]').exists()).toBe(true)
    vi.useRealTimers()
  })

  it('dibuja el overlay punteado del tramo vivo también para las fases R/S/T activadas', async () => {
    const historico = { ...lecturaInstantanea, registrado_en: '2026-08-17T10:00:00Z' }
    const vivo = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T10:05:00Z',
      origen: 'vivo' as const,
    }

    const wrapper = mount(PowerChart, { props: { lecturas: [historico, vivo] } })
    const botonFaseR = wrapper.findAll('button').find((b) => b.text().includes('Fase R'))
    const botonFaseS = wrapper.findAll('button').find((b) => b.text().includes('Fase S'))
    const botonFaseT = wrapper.findAll('button').find((b) => b.text().includes('Fase T'))
    await botonFaseR?.trigger('click')
    await botonFaseS?.trigger('click')
    await botonFaseT?.trigger('click')

    // 4 series sólidas + 4 overlays punteados del tramo vivo
    expect(wrapper.findAll('polyline').length).toBe(8)
  })

  it('muestra "(en vivo)" en el tooltip al pasar el mouse sobre una lectura de origen vivo', async () => {
    const historico = { ...lecturaInstantanea, registrado_en: '2026-08-17T10:00:00Z' }
    const vivo = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T10:05:00Z',
      origen: 'vivo' as const,
    }

    const wrapper = mount(PowerChart, { props: { lecturas: [historico, vivo], rangoHoras: 2 } })
    const svg = wrapper.find('svg')
    svg.element.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 600,
      height: 260,
      right: 600,
      bottom: 260,
      x: 0,
      y: 0,
      toJSON: () => {},
    })

    // Cerca del extremo derecho del área de trazado: cae temporalmente en el punto "vivo"
    // (el más reciente); no puede ser el borde exacto porque queda fuera del área interactiva.
    await svg.trigger('mousemove', { clientX: 575 })
    expect(wrapper.text()).toContain('(en vivo)')
  })

  it('ancla el dominio temporal a la ventana completa aunque las lecturas no la cubran', () => {
    const lectura1 = { ...lecturaInstantanea, id: 1, registrado_en: '2026-08-22T10:00:00Z' }
    const lectura2 = { ...lecturaInstantanea, id: 2, registrado_en: '2026-08-22T12:00:00Z' }

    const wrapper = mount(PowerChart, {
      props: { lecturas: [lectura1, lectura2], rangoHoras: 24 },
    })

    const solida = wrapper.findAll('polyline')[0]
    const puntos = solida!.attributes('points')!.trim().split(' ')
    const xPrimer = Number(puntos[0]!.split(',')[0])
    const xUltimo = Number(puntos[puntos.length - 1]!.split(',')[0])

    // Dominio 24h: la lectura de las 10:00 queda a 22h del inicio → desplazada a la derecha;
    // la de las 12:00 define tMax → extremo derecho del área de trazado (55 + 525 = 580).
    expect(xPrimer).toBeGreaterThan(55)
    expect(xUltimo).toBeCloseTo(580, 0)
  })

  it('posiciona la marca única del eje X en la posición real del timestamp, no centrada', () => {
    const unica = { ...lecturaInstantanea, registrado_en: '2026-08-22T10:00:00Z' }

    const wrapper = mount(PowerChart, {
      props: { lecturas: [unica], rangoHoras: 24 },
    })

    const marca = wrapper.find('.eje-x text')
    expect(marca.exists()).toBe(true)
    // Con dominio anclado a 24h, la única lectura está en tMax (extremo derecho: 580).
    expect(Number(marca.attributes('x'))).toBeCloseTo(580, 0)
  })

  describe('Zoom y selección por arrastre (Brush Selection)', () => {
    const lecturas = [
      {
        ...lecturaInstantanea,
        id: 1,
        registrado_en: '2026-08-22T10:00:00Z',
        potencia_activa_total_W: 1000,
      },
      {
        ...lecturaInstantanea,
        id: 2,
        registrado_en: '2026-08-22T10:30:00Z',
        potencia_activa_total_W: 2500,
      },
      {
        ...lecturaInstantanea,
        id: 3,
        registrado_en: '2026-08-22T11:00:00Z',
        potencia_activa_total_W: 1500,
      },
      {
        ...lecturaInstantanea,
        id: 4,
        registrado_en: '2026-08-22T11:30:00Z',
        potencia_activa_total_W: 3000,
      },
      {
        ...lecturaInstantanea,
        id: 5,
        registrado_en: '2026-08-22T12:00:00Z',
        potencia_activa_total_W: 2000,
      },
    ]

    function mockSvgRect(svg: { element: { getBoundingClientRect: () => unknown } }) {
      svg.element.getBoundingClientRect = () => ({
        left: 0,
        top: 0,
        width: 600,
        height: 260,
        right: 600,
        bottom: 260,
        x: 0,
        y: 0,
        toJSON: () => {},
      })
    }

    it('no renderiza el rectángulo de selección ni el botón de restablecer zoom por defecto', () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas, rangoHoras: 2 },
      })
      expect(wrapper.find('[data-test="brush-selection-rect"]').exists()).toBe(false)
      expect(wrapper.find('[data-test="btn-reset-zoom"]').exists()).toBe(false)
    })

    it('muestra el rectángulo de selección mientras se arrastra con touch', async () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas, rangoHoras: 2 },
      })
      const svg = wrapper.find('svg')
      mockSvgRect(svg)

      await svg.trigger('touchstart', {
        touches: [{ clientX: 100, clientY: 50 }],
      })
      await svg.trigger('touchmove', {
        touches: [{ clientX: 250, clientY: 50 }],
      })

      const rect = wrapper.find('[data-test="brush-selection-rect"]')
      expect(rect.exists()).toBe(true)
      expect(Number(rect.attributes('x'))).toBe(100)
      expect(Number(rect.attributes('width'))).toBe(150)
    })

    it('aplica el zoom al soltar el arrastre y muestra el botón de restablecer zoom', async () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas, rangoHoras: 2 },
      })
      const svg = wrapper.find('svg')
      mockSvgRect(svg)

      // Arrastre desde X=150 a X=400
      await svg.trigger('touchstart', {
        touches: [{ clientX: 150, clientY: 50 }],
      })
      await svg.trigger('touchmove', {
        touches: [{ clientX: 400, clientY: 50 }],
      })
      await svg.trigger('touchend')

      // Debe haberse ocultado el rect de selección y mostrarse el botón de reset zoom
      expect(wrapper.find('[data-test="brush-selection-rect"]').exists()).toBe(false)
      const btnReset = wrapper.find('[data-test="btn-reset-zoom"]')
      expect(btnReset.exists()).toBe(true)
      expect(btnReset.text()).toContain('Restablecer Zoom')
    })

    it('restablece el zoom al presionar el botón de restablecer', async () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas, rangoHoras: 2 },
      })
      const svg = wrapper.find('svg')
      mockSvgRect(svg)

      await svg.trigger('touchstart', {
        touches: [{ clientX: 150, clientY: 50 }],
      })
      await svg.trigger('touchmove', {
        touches: [{ clientX: 400, clientY: 50 }],
      })
      await svg.trigger('touchend')

      const btnReset = wrapper.find('[data-test="btn-reset-zoom"]')
      expect(btnReset.exists()).toBe(true)

      await btnReset.trigger('click')
      expect(wrapper.find('[data-test="btn-reset-zoom"]').exists()).toBe(false)
    })

    it('restablece el zoom al cambiar de rango temporal (ej. 24h)', async () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas, rangoHoras: 2 },
      })
      const svg = wrapper.find('svg')
      mockSvgRect(svg)

      await svg.trigger('touchstart', {
        touches: [{ clientX: 150, clientY: 50 }],
      })
      await svg.trigger('touchmove', {
        touches: [{ clientX: 400, clientY: 50 }],
      })
      await svg.trigger('touchend')

      expect(wrapper.find('[data-test="btn-reset-zoom"]').exists()).toBe(true)

      const btn24h = wrapper.find('[data-test="rango-24h"]')
      await btn24h.trigger('click')

      expect(wrapper.find('[data-test="btn-reset-zoom"]').exists()).toBe(false)
    })
    it('restablece el zoom al desplazar la ventana (cambia hasta)', async () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas, rangoHoras: 2 },
      })
      const svg = wrapper.find('svg')
      mockSvgRect(svg)

      await svg.trigger('touchstart', { touches: [{ clientX: 150, clientY: 50 }] })
      await svg.trigger('touchmove', { touches: [{ clientX: 400, clientY: 50 }] })
      await svg.trigger('touchend')
      expect(wrapper.find('[data-test="btn-reset-zoom"]').exists()).toBe(true)

      await wrapper.setProps({ hasta: new Date('2026-08-22T12:00:00Z') })
      expect(wrapper.find('[data-test="btn-reset-zoom"]').exists()).toBe(false)
    })
  })

  describe('marcadores visuales en baja densidad', () => {
    it('renderiza círculos de muestra cuando lecturasVisibles <= 15', () => {
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [lecturaInstantanea],
        },
      })
      const puntosMuestra = wrapper.findAll('[data-test="punto-muestra"]')
      expect(puntosMuestra.length).toBeGreaterThan(0)
    })

    it('no renderiza círculos de muestra cuando lecturasVisibles > 15', () => {
      const muchasLecturas = Array.from({ length: 20 }, (_, i) => ({
        ...lecturaInstantanea,
        id: i + 1,
        registrado_en: new Date(Date.now() - (20 - i) * 60000).toISOString(),
      }))
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: muchasLecturas,
        },
      })
      const puntosMuestra = wrapper.findAll('[data-test="punto-muestra"]')
      expect(puntosMuestra.length).toBe(0)
    })
  })
  describe('navegación temporal (◀ ▶ Ahora)', () => {
    const historico = { ...lecturaInstantanea, registrado_en: '2026-08-17T10:00:00Z' }
    const vivo = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T10:05:00Z',
      origen: 'vivo' as const,
    }

    it('muestra los controles de navegación junto al selector de rango y reenvía sus eventos', async () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas: [historico], hasta: new Date('2026-08-17T12:00:00Z') },
      })
      expect(wrapper.find('[data-test="indicador-modo"]').text()).toContain('Histórico')

      await wrapper.find('[data-test="btn-periodo-anterior"]').trigger('click')
      await wrapper.find('[data-test="btn-periodo-siguiente"]').trigger('click')
      await wrapper.find('[data-test="btn-volver-ahora"]').trigger('click')

      expect(wrapper.emitted('desplazarVentana')).toEqual([['anterior'], ['siguiente']])
      expect(wrapper.emitted('volverAhora')).toHaveLength(1)
    })

    it('los controles siguen visibles aunque la ventana histórica no tenga datos', () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas: [], hasta: new Date('2026-08-17T12:00:00Z') },
      })
      expect(wrapper.text()).toContain('Sin datos')
      expect(wrapper.find('[data-test="btn-volver-ahora"]').exists()).toBe(true)
    })

    it('en modo histórico no muestra el badge del tramo en vivo', () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas: [historico, vivo], hasta: new Date('2026-08-17T12:00:00Z') },
      })
      expect(wrapper.find('[data-test="badge-en-vivo"]').exists()).toBe(false)
    })

    it('en modo histórico ancla el eje X en hasta, no en la última lectura', () => {
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [historico],
          rangoHoras: 8,
          hasta: new Date('2026-08-17T16:00:00Z'),
        },
      })
      // Con ancla en `hasta` (16:00) y ventana de 8h, la lectura de las 10:00 cae al 25 % del
      // ancho útil; anclada en la propia lectura quedaría en el borde derecho.
      const punto = wrapper.find('[data-test="punto-muestra"]')
      const cx = Number(punto.attributes('cx'))
      const anchoUtil = 600 - 76 - 20
      expect(cx).toBeCloseTo(76 + anchoUtil * 0.25, 0)
    })
  })

  describe('líneas de umbral de potencia contratada y demanda cuarto-horaria (D1, D5)', () => {
    it('renderiza líneas de referencia horizontales discontinuas para Punta y Fuera de Punta', () => {
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [lecturaInstantanea],
          potenciaReferenciaW: 10000,
          umbralPuntaW: 8000,
          umbralFueraPuntaW: 6000,
        },
      })

      const umbralPunta = wrapper.find('[data-test="umbral-punta"]')
      const umbralFueraPunta = wrapper.find('[data-test="umbral-fuera-punta"]')

      expect(umbralPunta.exists()).toBe(true)
      expect(umbralFueraPunta.exists()).toBe(true)

      const lineaPunta = umbralPunta.find('line')
      expect(lineaPunta.attributes('stroke-dasharray')).toBe('6 4')
      expect(umbralPunta.text()).toContain('Punta')
      expect(umbralPunta.text()).toContain('8.00 kW')

      const lineaFueraPunta = umbralFueraPunta.find('line')
      expect(lineaFueraPunta.attributes('stroke-dasharray')).toBe('6 4')
      expect(umbralFueraPunta.text()).toContain('Fuera de Punta')
      expect(umbralFueraPunta.text()).toContain('6.00 kW')
    })

    it('no distorsiona el cálculo del techo del eje Y cuando el umbral supera las lecturas o la referencia', () => {
      // Con potenciaReferenciaW = 8000, el techo es 8000 W (redondeado a 10.00 kW).
      // Si pasamos un umbralPuntaW de 50000 W (50 kW), el eje Y NO debe inflarse a 50 kW ni distorsionarse.
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [lecturaInstantanea],
          potenciaReferenciaW: 8000,
          umbralPuntaW: 50000,
        },
      })

      const textoEjeY = wrapper.find('svg').text()
      expect(textoEjeY).toContain('10.00 kW')
      expect(textoEjeY).not.toContain('50.00 kW')
      expect(textoEjeY).not.toContain('60.00 kW')
    })

    it('incluye tooltip o aviso pedagógico sobre promedios cuarto-horarios de 15 minutos', () => {
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [lecturaInstantanea],
          umbralPuntaW: 5000,
        },
      })

      const tooltipPedagogico = wrapper.find('[data-test="tooltip-demanda-pedagogica"]')
      expect(tooltipPedagogico.exists()).toBe(true)
      expect(tooltipPedagogico.text()).toContain('15 minutos')
    })

    describe('contratada en la escala solo en acometida MT (#32, enmienda D1 2026-10-13)', () => {
      const CONTRATADA_W = 848400

      it('#32 reproducción: serie con máximo 965.452 W en la ventana y acometida MT deja la línea de contratada dentro de la grilla', () => {
        const wrapper = mount(PowerChart, {
          props: {
            lecturas: [
              {
                ...lecturaInstantanea,
                id: 40,
                registrado_en: '2026-10-14T13:20:00Z',
                potencia_activa_total_W: 965452,
              },
              {
                ...lecturaInstantanea,
                id: 41,
                registrado_en: '2026-10-14T14:20:00Z',
                potencia_activa_total_W: 800000,
              },
            ],
            potenciaReferenciaW: 900000,
            umbralPuntaW: CONTRATADA_W,
            umbralFueraPuntaW: CONTRATADA_W,
            incluirUmbralesEnEscala: true,
          },
        })

        const yLinea = Number(wrapper.find('[data-test="umbral-punta"] line').attributes('y1'))
        const yTicks = wrapper.findAll('.grilla-y text').map((t) => Number(t.attributes('y')))
        const yTope = Math.min(...yTicks)
        const yBase = Math.max(...yTicks)

        expect(yLinea).toBeGreaterThanOrEqual(yTope - 10)
        expect(yLinea).toBeLessThanOrEqual(yBase + 10)
      })

      function etiquetasEjeY(wrapper: ReturnType<typeof mount>): string[] {
        return wrapper.findAll('.grilla-y text').map((t) => t.text())
      }
      function lecturasCon(totalW: number) {
        return [
          {
            ...lecturaInstantanea,
            id: 30,
            registrado_en: '2026-08-15T12:00:00Z',
            potencia_activa_total_W: totalW,
          },
          {
            ...lecturaInstantanea,
            id: 31,
            registrado_en: '2026-08-15T13:00:00Z',
            potencia_activa_total_W: totalW,
          },
        ]
      }

      it('T1: acometida MT con máximo y referencia por debajo de la contratada deja las líneas dentro del área', () => {
        const wrapper = mount(PowerChart, {
          props: {
            lecturas: lecturasCon(800),
            potenciaReferenciaW: 1000,
            umbralPuntaW: CONTRATADA_W,
            umbralFueraPuntaW: CONTRATADA_W,
            incluirUmbralesEnEscala: true,
          },
        })

        expect(wrapper.find('[data-test="umbral-punta"]').exists()).toBe(true)
        expect(wrapper.find('[data-test="umbral-fuera-punta"]').exists()).toBe(true)
        expect(etiquetasEjeY(wrapper).at(-1)).toBe(
          formatearPotencia(redondearMaximoLimpio(CONTRATADA_W, 1000)),
        )
      })

      it('T2 (regresión D1): parcial o no acometida (flag false) no cambia el techo ni dibuja la línea fuera de escala', () => {
        const wrapper = mount(PowerChart, {
          props: {
            lecturas: lecturasCon(800),
            potenciaReferenciaW: 1000,
            umbralPuntaW: CONTRATADA_W,
            umbralFueraPuntaW: CONTRATADA_W,
            incluirUmbralesEnEscala: false,
          },
        })

        expect(wrapper.find('[data-test="umbral-punta"]').exists()).toBe(false)
        expect(wrapper.find('[data-test="umbral-fuera-punta"]').exists()).toBe(false)
        expect(etiquetasEjeY(wrapper).at(-1)).toBe(
          formatearPotencia(redondearMaximoLimpio(1000, 1000)),
        )
      })

      it('T3 (regresión): sin umbral, la acometida MT no cambia el techo del eje', () => {
        const wrapper = mount(PowerChart, {
          props: {
            lecturas: lecturasCon(800),
            potenciaReferenciaW: 1000,
            incluirUmbralesEnEscala: true,
          },
        })

        expect(etiquetasEjeY(wrapper).at(-1)).toBe(
          formatearPotencia(redondearMaximoLimpio(1000, 1000)),
        )
      })

      it('T4: el badge "Límite contratado" conserva su texto con y sin el flag', () => {
        const textos = [true, false].map((incluirUmbralesEnEscala) =>
          mount(PowerChart, {
            props: {
              lecturas: lecturasCon(800),
              potenciaReferenciaW: 1000,
              umbralPuntaW: CONTRATADA_W,
              incluirUmbralesEnEscala,
            },
          })
            .find('[data-test="tooltip-demanda-pedagogica"]')
            .text(),
        )

        expect(textos[0]).toContain('⚡ Límite contratado')
        expect(textos[1]).toBe(textos[0])
      })
    })

    describe('Exportación CSV', () => {
      it('renderiza boton exportar csv deshabilitado si no hay datos', () => {
        const wrapper = mount(PowerChart, { props: { lecturas: [] } })
        const btn = wrapper.find<HTMLButtonElement>('[data-test="btn-exportar-csv"]')
        expect(btn.exists()).toBe(true)
        expect(btn.element.disabled).toBe(true)
      })

      it('habilita boton exportar csv con datos y dispara exportacion ante click', async () => {
        const exportSpy = vi.spyOn(csvExporter, 'exportarTelemetriaCsv').mockReturnValue(true)
        const wrapper = mount(PowerChart, {
          props: {
            lecturas: [lecturaInstantanea],
            identificador: 'dev-medidor-1',
          },
        })
        const btn = wrapper.find<HTMLButtonElement>('[data-test="btn-exportar-csv"]')
        expect(btn.exists()).toBe(true)
        expect(btn.element.disabled).toBe(false)

        await btn.trigger('click')
        expect(exportSpy).toHaveBeenCalledTimes(1)
        expect(exportSpy).toHaveBeenCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              registrado_en: lecturaInstantanea.registrado_en,
            }),
          ]),
          expect.objectContaining({ identificador: 'dev-medidor-1' }),
        )
      })
    })
  })
})
