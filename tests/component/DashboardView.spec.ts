import { config, flushPromises, shallowMount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DELAY_AVISO_REDIRECCION_MS } from '@/shared/composables/useAvisoRedireccion'

const {
  estado,
  penalizacion,
  seleccionarDispositivoMock,
  resolverMock,
  reconectarMock,
  recargarTelemetriaMock,
  cargarInstantaneasMock,
  cargarEnergiasAgregadasMock,
} = vi.hoisted(() => ({
  estado: {
    dispositivos: {
      catalogo: [] as unknown[],
      seleccionadoId: null as string | null,
      plantaCatalogo: 'p1' as string | null,
      seleccionado: null as { fases_con_ti?: string | null } | null,
      error: null as string | null,
    },
    telemetria: {
      conectado: false,
      conectando: false,
      desconectado: true,
      ultima: null as { instantanea: unknown; energia: unknown } | null,
      instantaneas: [] as unknown[],
      instantaneasHistograma: [] as unknown[],
      energias: [] as unknown[],
      energiasAgregadas: [] as unknown[],
      diagnosticoFasorial: null as unknown,
      error: null as string | null,
      cargarInstantaneas: vi.fn(),
      cargarEnergiasAgregadas: vi.fn(),
    },
    alertas: { items: [] as unknown[], resolver: null as unknown as () => Promise<void> },
  },
  penalizacion: {
    visible: false,
    datos: null as unknown,
    argumentos: [] as (() => unknown)[],
  },
  seleccionarDispositivoMock: vi.fn(),
  resolverMock: vi.fn(),
  reconectarMock: vi.fn(),
  recargarTelemetriaMock: vi.fn(),
  cargarInstantaneasMock: vi.fn(),
  cargarEnergiasAgregadasMock: vi.fn(),
}))

/**
 * Ruta mutable y reactiva (`name`, `params`, `query`): `replaceMock`/`pushMock` simulan
 * `router.replace`/`router.push` mutando este mismo objeto, así `useSeleccionTelemetria` y
 * `useVentanaTemporalUrl` recalculan sus `computed` como en el navegador real. Una navegación con
 * solo `{ query }` conserva `name` y `params`, como Vue Router.
 */
interface DestinoMock {
  name?: string
  params?: Record<string, string>
  query?: Record<string, string>
}
const { queryMock, paramsMock, replaceMock, pushMock } = vi.hoisted(() => ({
  queryMock: {} as Record<string, string>,
  paramsMock: {} as Record<string, string>,
  replaceMock: vi.fn(),
  pushMock: vi.fn(),
}))
vi.mock('vue-router', async () => {
  const { reactive } = await import('vue')
  const route = reactive({
    name: 'planta' as string,
    params: paramsMock,
    query: queryMock,
  })
  function aplicar(to: DestinoMock): void {
    if (to.name) route.name = to.name
    if (to.params) {
      for (const clave of Object.keys(route.params)) delete route.params[clave]
      Object.assign(route.params, to.params)
    }
    for (const clave of Object.keys(route.query)) delete route.query[clave]
    Object.assign(route.query, to.query ?? {})
  }
  return {
    useRoute: () => route,
    useRouter: () => ({
      replace: (to: DestinoMock) => {
        replaceMock(to)
        aplicar(to)
      },
      push: (to: DestinoMock) => {
        pushMock(to)
        aplicar(to)
      },
    }),
  }
})
// `useSeleccionTelemetria` resuelve slug/UUID de planta contra este store
// (`specs/slugs-legibles-en-url.md`); sin plantas cargadas, cae al valor crudo de la ruta.
vi.mock('@/features/telemetria/stores/dispositivos', () => ({
  useDispositivosStore: () => ({
    plantas: [],
    plantaPorSlugOId: () => null,
  }),
}))
vi.mock('@/features/telemetria/composables/useTelemetryDashboard', () => ({
  useTelemetryDashboard: () => ({
    dispositivos: estado.dispositivos,
    telemetria: {
      ...estado.telemetria,
      cargarInstantaneas: cargarInstantaneasMock,
      cargarEnergiasAgregadas: cargarEnergiasAgregadasMock,
    },
    alertas: estado.alertas,
    seleccionarDispositivo: seleccionarDispositivoMock,
    reconectar: reconectarMock,
    recargarTelemetria: recargarTelemetriaMock,
    dispositivoSeleccionado: null,
    cargarDispositivos: vi.fn(),
    cargarHistorico: vi.fn(),
    conectarEnVivo: vi.fn(),
  }),
}))

const cargarJerarquiaMock = vi.fn()
/** Estado mutable de la jerarquía para verificar el cableado de carga/error (FR-C2, FR-E1/E2). */
const jerarquiaEstado = vi.hoisted(() => ({
  cargando: false,
  error: null as string | null,
}))
/**
 * Marca reactiva de "planta no permitida" y del par (`plantaId`, `nodos`) que devuelve el
 * backend para la jerarquía vigente — separado de `plantaId` en la ruta para poder simular que
 * la jerarquía todavía es la de la planta anterior (la carga es async).
 */
const jerarquiaReactiva = vi.hoisted(() => ({
  estado: {
    plantaNoPermitida: false,
    plantaId: 'planta-1' as string | null,
    nodos: [] as unknown[],
  },
}))
vi.mock('@/features/telemetria/stores/jerarquiaDispositivos', async () => {
  const { reactive } = await import('vue')
  jerarquiaReactiva.estado = reactive({
    plantaNoPermitida: false,
    plantaId: 'planta-1',
    nodos: [],
  })
  return {
    useJerarquiaDispositivosStore: () => ({
      get plantaNoPermitida() {
        return jerarquiaReactiva.estado.plantaNoPermitida
      },
      areas: [],
      get nodos() {
        return jerarquiaReactiva.estado.nodos
      },
      get plantaId() {
        return jerarquiaReactiva.estado.plantaId
      },
      cargando: jerarquiaEstado.cargando,
      error: jerarquiaEstado.error,
      nombreNodo: (id: string) => (id === 'node-total-planta' ? 'Total Planta' : id),
      cargarJerarquia: cargarJerarquiaMock,
    }),
  }
})

const nodoTelemetriaEstado = vi.hoisted(() => ({
  cargando: false,
  error: null as string | null,
  resumen: null as unknown,
  /** Argumentos con los que DashboardView invocó el composable (para verificar `hasta`). */
  argumentos: [] as unknown[],
}))
vi.mock('@/features/telemetria/composables/useTelemetriaNodo', async () => {
  const { ref } = await import('vue')
  return {
    useTelemetriaNodo: (...args: unknown[]) => {
      nodoTelemetriaEstado.argumentos = args
      return {
        resumen: ref(nodoTelemetriaEstado.resumen),
        lecturas: ref([]),
        cargando: ref(nodoTelemetriaEstado.cargando),
        error: ref(nodoTelemetriaEstado.error),
        datosDesde: ref(null),
        potenciaReferenciaW: ref(null),
        recargar: vi.fn(),
      }
    },
  }
})

vi.mock('@/features/telemetria/composables/usePenalizacionReactiva', async () => {
  const { ref } = await import('vue')
  return {
    usePenalizacionReactiva: (...args: (() => unknown)[]) => {
      penalizacion.argumentos = args
      return { visible: ref(penalizacion.visible), datos: ref(penalizacion.datos) }
    },
  }
})

vi.mock('@/core/services/tuya.service', () => ({
  obtenerEstadoNotificador: vi.fn(),
}))
const ESTADO_TUYA = {
  alarmaActiva: false,
  potenciaAdquiridaW: 5000,
  potenciaContratadaW: 10000,
  porcentajeUso: 50,
  ultimoEvento: new Date('2026-10-29T12:00:00Z'),
}

import { obtenerEstadoNotificador } from '@/core/services/tuya.service'
import BannerEstadoEnlace from '@/features/telemetria/components/BannerEstadoEnlace.vue'
import DashboardView from '@/features/telemetria/views/DashboardView.vue'
import EnergyChart from '@/features/telemetria/components/EnergyChart.vue'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'

describe('features/telemetria/views/DashboardView', () => {
  beforeEach(() => {
    config.global.stubs.DashboardCabeceraEstado = false
    config.global.stubs.DashboardSelectorNivelIsa101 = false
    config.global.stubs.DashboardAnalisisAvanzado = false
    config.global.stubs.DashboardModoNodo = false
    config.global.stubs.DashboardModoDispositivo = false
    estado.dispositivos.error = null
    estado.dispositivos.catalogo = []
    estado.dispositivos.seleccionadoId = null
    estado.dispositivos.plantaCatalogo = 'p1'
    estado.dispositivos.seleccionado = null
    estado.telemetria.conectado = false
    estado.telemetria.conectando = false
    estado.telemetria.desconectado = true
    estado.telemetria.ultima = null
    estado.telemetria.instantaneas = []
    estado.telemetria.instantaneasHistograma = []
    estado.telemetria.energias = []
    estado.telemetria.energiasAgregadas = []
    estado.alertas.items = []
    estado.alertas.resolver = resolverMock
    jerarquiaEstado.cargando = false
    jerarquiaEstado.error = null
    cargarJerarquiaMock.mockReset()
    jerarquiaReactiva.estado.plantaNoPermitida = false
    jerarquiaReactiva.estado.plantaId = 'planta-1'
    jerarquiaReactiva.estado.nodos = []
    penalizacion.visible = false
    penalizacion.datos = null
    penalizacion.argumentos = []
    seleccionarDispositivoMock.mockReset()
    resolverMock.mockReset()
    reconectarMock.mockReset()
    cargarInstantaneasMock.mockReset()
    cargarEnergiasAgregadasMock.mockReset()
    for (const clave of Object.keys(queryMock)) delete queryMock[clave]
    for (const clave of Object.keys(paramsMock)) delete paramsMock[clave]
    paramsMock.plantaId = 'p1'
    replaceMock.mockReset()
    pushMock.mockReset()
    nodoTelemetriaEstado.cargando = false
    nodoTelemetriaEstado.error = null
    nodoTelemetriaEstado.resumen = null
  })

  it('muestra estado Desconectado y botón de reconexión por defecto', () => {
    const wrapper = shallowMount(DashboardView)
    expect(wrapper.findComponent(BannerEstadoEnlace).props('estado')).toBe('desconectado')
    expect(wrapper.find('[data-test="estado-conexion"]').exists()).toBe(false)
    const boton = wrapper.find('[data-test="boton-reconectar"]')
    expect(boton.exists()).toBe(true)
    expect(boton.text()).toContain('Reconectar')
  })

  it('ejecuta reconectar al hacer clic en el botón de reconexión', async () => {
    const wrapper = shallowMount(DashboardView)
    const boton = wrapper.find('[data-test="boton-reconectar"]')
    await boton.trigger('click')
    expect(reconectarMock).toHaveBeenCalledTimes(1)
  })

  it('informa la reconexión cuando el websocket está en proceso de handshake y oculta botón', () => {
    estado.telemetria.conectando = true
    estado.telemetria.desconectado = false
    const wrapper = shallowMount(DashboardView)
    expect(wrapper.findComponent(BannerEstadoEnlace).props('estado')).toBe('conectando')
    expect(wrapper.find('[data-test="boton-reconectar"]').exists()).toBe(false)
  })

  it('muestra En vivo cuando el websocket está conectado y oculta botón', () => {
    estado.telemetria.conectado = true
    estado.telemetria.desconectado = false
    const wrapper = shallowMount(DashboardView)
    expect(wrapper.text()).toContain('En vivo')
    expect(wrapper.find('[data-test="boton-reconectar"]').exists()).toBe(false)
  })

  it('muestra el error de dispositivos', () => {
    estado.dispositivos.error = 'fallo de red'
    const wrapper = shallowMount(DashboardView)
    expect(wrapper.get('[role="alert"]').text()).toContain('fallo de red')
  })

  it('aplica ordenamiento responsivo mobile-first con PowerChart en los bloques primarios', () => {
    const wrapper = shallowMount(DashboardView)
    const powerChartContenedor = wrapper.find('[data-test="contenedor-power-chart"]')

    expect(powerChartContenedor.exists()).toBe(true)
    expect(powerChartContenedor.classes()).toContain('order-3')
    expect(powerChartContenedor.classes()).toContain('lg:order-3')
  })

  it('arranca con "Análisis avanzado" colapsado y lo expande al hacer clic', async () => {
    const wrapper = shallowMount(DashboardView)
    const slot = wrapper.find('[data-test="slot-analisis-avanzado"]')
    const toggle = wrapper.find('[data-test="btn-toggle-analisis-avanzado"]')

    expect(slot.classes()).toContain('grid-rows-[0fr]')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[data-test="contenedor-voltage-gauges"]').exists()).toBe(true)

    await toggle.trigger('click')

    expect(slot.classes()).toContain('grid-rows-[1fr]')
    expect(toggle.attributes('aria-expanded')).toBe('true')
  })

  it('el menú Documentación arranca cerrado y abre los modales de Guías SGE y Normativas', async () => {
    const wrapper = shallowMount(DashboardView)

    expect(wrapper.find('[data-test="menu-docs-panel"]').exists()).toBe(false)

    await wrapper.find('[data-test="btn-abrir-menu-docs"]').trigger('click')
    expect(wrapper.find('[data-test="menu-docs-panel"]').exists()).toBe(true)

    const btnSgeDocs = wrapper.find('[data-test="btn-abrir-sge-docs"]')
    expect(btnSgeDocs.exists()).toBe(true)
    await btnSgeDocs.trigger('click')
    expect(wrapper.findComponent({ name: 'SgeDocumentationModal' }).props('abierto')).toBe(true)
    // El menú se cierra al elegir una opción
    expect(wrapper.find('[data-test="menu-docs-panel"]').exists()).toBe(false)
  })

  it('abre y cierra el modal de criterios normativos al hacer clic en btn-abrir-normativas', async () => {
    const wrapper = shallowMount(DashboardView)
    await wrapper.find('[data-test="btn-abrir-menu-docs"]').trigger('click')
    const btn = wrapper.find('[data-test="btn-abrir-normativas"]')
    expect(btn.exists()).toBe(true)

    // Al hacer click se abre el modal
    await btn.trigger('click')
    expect(wrapper.findComponent({ name: 'NormativeCriteriaModal' }).props('abierto')).toBe(true)
  })

  it('muestra banner de error de telemetría con botón de reintento y llama a recargarTelemetria', async () => {
    estado.telemetria.error = 'Ocurrió un error en el servidor'
    const wrapper = shallowMount(DashboardView)

    const bannerError = wrapper.find('[data-test="banner-error-telemetria"]')
    expect(bannerError.exists()).toBe(true)
    expect(bannerError.attributes('role')).toBe('alert')
    expect(bannerError.text()).toContain('Ocurrió un error en el servidor')

    const btnReintentar = wrapper.find('[data-test="btn-reintentar-telemetria"]')
    expect(btnReintentar.exists()).toBe(true)

    await btnReintentar.trigger('click')
    expect(recargarTelemetriaMock).toHaveBeenCalledTimes(1)
  })

  it('cambia el rango de energía a 12m, adapta el título y llama a cargarEnergiasAgregadas', async () => {
    estado.dispositivos.seleccionadoId = 'dev-1'
    const wrapper = shallowMount(DashboardView, {
      global: {
        stubs: {
          BaseCard: false,
        },
      },
    })

    expect(wrapper.html()).toContain('Energía activa (últimos 30 días)')

    const energyChart = wrapper.findComponent(EnergyChart)
    expect(energyChart.exists()).toBe(true)

    await energyChart.vm.$emit('cambiarRango', '12m', 365)
    expect(cargarEnergiasAgregadasMock).toHaveBeenCalledWith('dev-1', 'month', 365)
    expect(wrapper.html()).toContain('Energía activa (últimos 12 meses)')
  })

  it('cambia el rango de potencia activa, adapta el título y llama a cargarInstantaneas', async () => {
    estado.dispositivos.seleccionadoId = 'dev-1'
    const wrapper = shallowMount(DashboardView, {
      global: {
        stubs: {
          BaseCard: false,
        },
      },
    })

    const powerChart = wrapper.findComponent(PowerChart)
    expect(powerChart.exists()).toBe(true)
    expect(powerChart.props('cargando')).toBe(false)

    await powerChart.vm.$emit('cambiarRango', 1)
    expect(cargarInstantaneasMock).toHaveBeenCalledWith('dev-1', 1, false, null)
    expect(wrapper.html()).toContain('Potencia activa (última hora)')

    await powerChart.vm.$emit('cambiarRango', 8)
    expect(cargarInstantaneasMock).toHaveBeenCalledWith('dev-1', 8, false, null)
    expect(wrapper.html()).toContain('Potencia activa (últimas 8 horas)')

    await powerChart.vm.$emit('cambiarRango', 168)
    expect(cargarInstantaneasMock).toHaveBeenCalledWith('dev-1', 168, false, null)
    expect(wrapper.html()).toContain('Potencia activa (últimos 7 días)')
  })

  it('◀ pasa a modo histórico: recarga el dispositivo con hasta y cambia el título a fechas', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-24T12:00:00Z'))
    try {
      estado.dispositivos.seleccionadoId = 'dev-1'
      const wrapper = shallowMount(DashboardView, { global: { stubs: { BaseCard: false } } })
      const powerChart = wrapper.findComponent(PowerChart)
      expect(powerChart.props('hasta')).toBeNull()

      await powerChart.vm.$emit('desplazarVentana', 'anterior')

      const hastaEsperado = new Date('2026-09-23T12:00:00Z')
      expect(cargarInstantaneasMock).toHaveBeenLastCalledWith('dev-1', 24, false, hastaEsperado)
      expect(wrapper.findComponent(PowerChart).props('hasta')).toEqual(hastaEsperado)
      expect(wrapper.html()).not.toContain('últimas 24 horas')
      expect(wrapper.html()).toMatch(/Potencia activa \(\d{1,2}\/\d{1,2} \d{2}:\d{2} – /)
      // El nodo recibe el mismo `hasta` reactivo.
      const hastaNodo = nodoTelemetriaEstado.argumentos[3] as { value: Date | null }
      expect(hastaNodo.value).toEqual(hastaEsperado)
    } finally {
      vi.useRealTimers()
    }
  })

  it('abre la ventana que trae la URL (?periodo=&conta=) y la escribe al navegar (T8)', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-24T12:00:00Z'))
    try {
      estado.dispositivos.seleccionadoId = 'dev-1'
      paramsMock.dispositivoId = 'dev-1'
      Object.assign(queryMock, {
        periodo: '8h',
        conta: '2026-09-20T14:00:00Z',
      })
      const wrapper = shallowMount(DashboardView, { global: { stubs: { BaseCard: false } } })
      const powerChart = wrapper.findComponent(PowerChart)
      expect(powerChart.props('rangoHoras')).toBe(8)
      expect(powerChart.props('hasta')).toEqual(new Date('2026-09-20T14:00:00Z'))

      await powerChart.vm.$emit('desplazarVentana', 'anterior')
      const hastaEsperado = new Date('2026-09-20T06:00:00Z')
      expect(cargarInstantaneasMock).toHaveBeenLastCalledWith('dev-1', 8, false, hastaEsperado)
      await wrapper.vm.$nextTick()
      expect(replaceMock).toHaveBeenLastCalledWith({
        query: { periodo: '8h', conta: '2026-09-20T06:00:00Z' },
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it('cambiar el ancho en modo histórico conserva hasta, y "Ahora" vuelve a vivo', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-24T12:00:00Z'))
    try {
      estado.dispositivos.seleccionadoId = 'dev-1'
      const wrapper = shallowMount(DashboardView, { global: { stubs: { BaseCard: false } } })
      const powerChart = wrapper.findComponent(PowerChart)
      await powerChart.vm.$emit('desplazarVentana', 'anterior')
      const hasta = new Date('2026-09-23T12:00:00Z')

      await powerChart.vm.$emit('cambiarRango', 8)
      expect(cargarInstantaneasMock).toHaveBeenLastCalledWith('dev-1', 8, false, hasta)

      await powerChart.vm.$emit('volverAhora')
      expect(cargarInstantaneasMock).toHaveBeenLastCalledWith('dev-1', 8, false, null)
      expect(wrapper.findComponent(PowerChart).props('hasta')).toBeNull()
      expect(wrapper.html()).toContain('Potencia activa (últimas 8 horas)')
    } finally {
      vi.useRealTimers()
    }
  })

  it('renderiza la card del histograma de distribución de consumo, a todo el ancho', () => {
    const wrapper = shallowMount(DashboardView)
    const contenedor = wrapper.find('[data-test="contenedor-power-histogram"]')

    expect(contenedor.exists()).toBe(true)
    expect(contenedor.classes()).toContain('lg:col-span-3')
    expect(wrapper.html()).toContain('Distribución de consumo (potencia activa, últimos 7 días)')
  })

  it('renderiza la card de diagnostico fasorial cuando hay diagnostico disponible', () => {
    estado.telemetria.diagnosticoFasorial = {
      dispositivo_id: 'dev-1',
      secuencia_fases: 'DIRECTA',
      rotacion_correcta: true,
      fases: {
        R: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: 0,
          tc_invertido_180: false,
        },
        S: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: -120,
          tc_invertido_180: false,
        },
        T: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: 120,
          tc_invertido_180: false,
        },
      },
      alertas_fasoriales: [],
    }
    const wrapper = shallowMount(DashboardView)
    const contenedor = wrapper.find('[data-test="contenedor-diagnostico-fasorial"]')
    expect(contenedor.exists()).toBe(true)
    expect(contenedor.classes()).toContain('lg:col-span-3')
  })

  it('colapsa el diagnostico fasorial y muestra la nota de instalación monofásica (D-16)', () => {
    // Powermeter domiciliario de la cuenta invitado: fases_con_ti="R" (D-16, resuelto en backend)
    estado.dispositivos.seleccionado = { fases_con_ti: 'R' }
    estado.telemetria.diagnosticoFasorial = {
      dispositivo_id: 'dev-1',
      secuencia_fases: 'DIRECTA',
      rotacion_correcta: true,
      fases: {
        R: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: 0,
          tc_invertido_180: false,
        },
        S: {
          tension_v: 0,
          corriente_a: 0,
          potencia_activa_w: 0,
          potencia_reactiva_var: 0,
          factor_potencia: 0,
          angulo_fasorial_grados: -120,
          tc_invertido_180: false,
        },
        T: {
          tension_v: 0,
          corriente_a: 0,
          potencia_activa_w: 0,
          potencia_reactiva_var: 0,
          factor_potencia: 0,
          angulo_fasorial_grados: 120,
          tc_invertido_180: false,
        },
      },
      alertas_fasoriales: [],
    }

    const wrapper = shallowMount(DashboardView)

    // El diagrama fasorial se colapsa aunque el backend haya emitido un diagnóstico
    expect(wrapper.find('[data-test="contenedor-diagnostico-fasorial"]').exists()).toBe(false)

    // En su lugar, se muestra la nota de instalación monofásica
    const nota = wrapper.find('[data-test="nota-instalacion-monofasica"]')
    expect(nota.exists()).toBe(true)
    expect(nota.text()).toContain('Instalación monofásica')
  })

  it('muestra el diagnostico fasorial normalmente cuando el dispositivo es trifásico', () => {
    estado.dispositivos.seleccionado = { fases_con_ti: 'R,S,T' }
    estado.telemetria.diagnosticoFasorial = {
      dispositivo_id: 'dev-1',
      secuencia_fases: 'DIRECTA',
      rotacion_correcta: true,
      fases: {
        R: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: 0,
          tc_invertido_180: false,
        },
        S: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: -120,
          tc_invertido_180: false,
        },
        T: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: 120,
          tc_invertido_180: false,
        },
      },
      alertas_fasoriales: [],
    }

    const wrapper = shallowMount(DashboardView)

    expect(wrapper.find('[data-test="contenedor-diagnostico-fasorial"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="nota-instalacion-monofasica"]').exists()).toBe(false)
  })

  it('al elegir "seleccionar-nodo" muestra la telemetría agregada del nodo en vez del dispositivo', async () => {
    // La reconciliación URL↔store solo valida/escribe la selección contra un catálogo no vacío.
    estado.dispositivos.catalogo = [{ id: 'dev-1' }]
    const wrapper = shallowMount(DashboardView, {
      global: { stubs: { BaseCard: false } },
    })

    // Por defecto: modo dispositivo (comportamiento histórico)
    expect(wrapper.find('[data-test="contenedor-latest-reading"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="contenedor-nodo-resumen"]').exists()).toBe(false)

    await wrapper
      .findComponent(SelectorJerarquicoDispositivo)
      .vm.$emit('seleccionar-nodo', 'node-total-planta')

    expect(wrapper.find('[data-test="contenedor-nodo-resumen"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="contenedor-latest-reading"]').exists()).toBe(false)
    // El análisis avanzado (voltímetros, energía, fasorial) no aplica a un nodo agregado.
    expect(wrapper.find('[data-test="btn-toggle-analisis-avanzado"]').exists()).toBe(false)

    // Volver a elegir un dispositivo normal restaura el modo dispositivo.
    await wrapper.findComponent(SelectorJerarquicoDispositivo).vm.$emit('seleccionar', 'dev-1')

    expect(wrapper.find('[data-test="contenedor-latest-reading"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="contenedor-nodo-resumen"]').exists()).toBe(false)
    expect(seleccionarDispositivoMock).toHaveBeenCalledWith('dev-1')
  })

  it('pasa cargando/error de useTelemetriaNodo como props a LatestReadingCard en modo nodo', async () => {
    nodoTelemetriaEstado.cargando = true
    nodoTelemetriaEstado.error = 'nodo inexistente'
    const wrapper = shallowMount(DashboardView, {
      global: { stubs: { BaseCard: false } },
    })

    await wrapper
      .findComponent(SelectorJerarquicoDispositivo)
      .vm.$emit('seleccionar-nodo', 'node-total-planta')

    const nodoResumen = wrapper.findComponent(LatestReadingCard)
    expect(nodoResumen.props('modo')).toBe('nodo')
    expect(nodoResumen.props('cargandoNodo')).toBe(true)
    expect(nodoResumen.props('errorNodo')).toBe('nodo inexistente')
  })

  it('renderiza DemandaMensualCard y pasa umbrales a PowerChart cuando el nodo posee configuración de demanda', async () => {
    nodoTelemetriaEstado.resumen = {
      planta_id: 'p1',
      nodo_id: 'node-total-planta',
      es_virtual: true,
      dispositivos_ids: ['dev-1', 'dev-2'],
      potencia_activa_total_w: 120000,
      dispositivos_sin_dato: [],
      potencia_contratada_punta_kw: 150,
      potencia_contratada_fuera_punta_kw: 180,
      potencia_adquirida_punta_en_curso_kw: 130,
      potencia_adquirida_fuera_punta_en_curso_kw: 160,
    }

    estado.dispositivos.catalogo = [{ id: 'dev-1' }]
    const wrapper = shallowMount(DashboardView, {
      global: { stubs: { BaseCard: false } },
    })
    await wrapper
      .findComponent(SelectorJerarquicoDispositivo)
      .vm.$emit('seleccionar-nodo', 'node-total-planta')

    expect(wrapper.find('[data-test="contenedor-demanda-mensual"]').exists()).toBe(true)

    const powerChart = wrapper.findComponent(PowerChart)
    expect(powerChart.props('umbralPuntaW')).toBe(150000)
    expect(powerChart.props('umbralFueraPuntaW')).toBe(180000)
  })

  it('sin dispositivo en la ruta, reemplaza la URL con el default de la planta (replace, no push)', () => {
    estado.dispositivos.catalogo = [{ id: 'dev-1' }]
    estado.dispositivos.seleccionadoId = 'dev-1'

    shallowMount(DashboardView)

    expect(replaceMock).toHaveBeenCalledWith({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'p1', dispositivoId: 'dev-1' },
      query: {},
    })
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('si la ruta trae un dispositivo válido, manda sobre el default del store', () => {
    estado.dispositivos.catalogo = [{ id: 'dev-1' }, { id: 'dev-2' }]
    estado.dispositivos.seleccionadoId = 'dev-1'
    paramsMock.dispositivoId = 'dev-2'

    shallowMount(DashboardView)

    expect(seleccionarDispositivoMock).toHaveBeenCalledWith('dev-2')
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('un dispositivo que no está en el catálogo de la planta cae al default con replace (T8)', () => {
    estado.dispositivos.catalogo = [{ id: 'dev-1' }]
    estado.dispositivos.seleccionadoId = 'dev-1'
    paramsMock.dispositivoId = 'de-otra-planta'

    shallowMount(DashboardView)

    expect(replaceMock).toHaveBeenCalledWith({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'p1', dispositivoId: 'dev-1' },
      query: {},
    })
  })

  it('no reconcilia contra un catálogo de otra planta (todavía cargando la nueva)', () => {
    estado.dispositivos.catalogo = [{ id: 'dev-1' }]
    estado.dispositivos.seleccionadoId = 'dev-1'
    estado.dispositivos.plantaCatalogo = 'p-anterior'
    paramsMock.dispositivoId = 'dev-9'

    shallowMount(DashboardView)

    expect(replaceMock).not.toHaveBeenCalled()
    expect(seleccionarDispositivoMock).not.toHaveBeenCalled()
  })

  it('pide la jerarquía de la planta de la ruta (T7)', () => {
    shallowMount(DashboardView)

    expect(cargarJerarquiaMock).toHaveBeenCalledWith('p1')
  })

  it('elegir un nodo navega con push conservando la planta (D1)', async () => {
    estado.dispositivos.catalogo = [{ id: 'dev-1' }]
    paramsMock.dispositivoId = 'dev-1'
    estado.dispositivos.seleccionadoId = 'dev-1'
    const wrapper = shallowMount(DashboardView, { global: { stubs: { BaseCard: false } } })

    await wrapper
      .findComponent(SelectorJerarquicoDispositivo)
      .vm.$emit('seleccionar-nodo', 'node-total-planta')

    expect(pushMock).toHaveBeenCalledWith({
      name: 'dashboard-nodo',
      params: { plantaId: 'p1', nodoId: 'node-total-planta' },
      query: {},
    })
  })

  it('cablea el estado y la capacidad del selector jerárquico y reintenta su carga', async () => {
    jerarquiaEstado.cargando = false
    jerarquiaEstado.error = 'Sin conexión con la jerarquía'
    // `BaseCard` no debe quedar stubeado: el slot por defecto es donde vive el selector.
    const wrapper = shallowMount(DashboardView, { global: { stubs: { BaseCard: false } } })
    const selector = wrapper.findComponent(SelectorJerarquicoDispositivo)

    // El Dashboard es el host que sí atiende `seleccionar-nodo`: declara la capacidad.
    expect(selector.props('permiteNodoAgregado')).toBe(true)
    expect(selector.props('error')).toBe('Sin conexión con la jerarquía')
    expect(selector.props('cargando')).toBe(false)

    await selector.vm.$emit('reintentar')
    expect(cargarJerarquiaMock).toHaveBeenCalled()
  })

  it('si la planta de la ruta no está permitida, avisa y tras el delay reemplaza por la entrada del Dashboard (CU-6)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    paramsMock.dispositivoId = 'dev-1'
    queryMock.periodo = '8h'
    shallowMount(DashboardView)

    jerarquiaReactiva.estado.plantaNoPermitida = true
    await Promise.resolve()

    expect(replaceMock).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(DELAY_AVISO_REDIRECCION_MS)

    expect(replaceMock).toHaveBeenCalledWith({ name: 'dashboard', query: { periodo: '8h' } })
    vi.useRealTimers()
  })

  it('no auto-selecciona un nodo MT mientras la jerarquía cargada es todavía la de la planta anterior', async () => {
    // La ruta ya pasó a "p1", pero la jerarquía en el store sigue siendo la de "planta-vieja"
    // (fetch async en vuelo): sin el guard, `arbolUnifilar` usaría esos nodos ajenos.
    jerarquiaReactiva.estado.plantaId = 'planta-vieja'
    jerarquiaReactiva.estado.nodos = [
      {
        id: 'node-mt-vieja',
        parent_id: null,
        nombre: 'MT',
        tipo: 'acometida',
        nivel_tension: 'MT',
      },
    ]
    shallowMount(DashboardView)
    await Promise.resolve()

    expect(pushMock).not.toHaveBeenCalled()
  })

  it('auto-selecciona el nodo MT una vez que la jerarquía corresponde a la planta de la ruta', async () => {
    jerarquiaReactiva.estado.plantaId = 'p1'
    jerarquiaReactiva.estado.nodos = [
      { id: 'node-mt-p1', parent_id: null, nombre: 'MT', tipo: 'acometida', nivel_tension: 'MT' },
    ]
    shallowMount(DashboardView)
    await Promise.resolve()

    expect(pushMock).toHaveBeenCalledWith({
      name: 'dashboard-nodo',
      params: { plantaId: 'p1', nodoId: 'node-mt-p1' },
      query: {},
    })
  })

  // #97: el GET del notificador publica comandos MQTT a la alarma sonora (#98). Apagado por defecto.
  describe('notificador Tuya (VITE_FEATURE_TUYA_NOTIFICADOR)', () => {
    beforeEach(() => {
      vi.mocked(obtenerEstadoNotificador).mockReset()
      vi.mocked(obtenerEstadoNotificador).mockResolvedValue(ESTADO_TUYA)
    })

    afterEach(() => {
      vi.unstubAllEnvs()
    })

    async function montarEnModoNodo() {
      estado.dispositivos.catalogo = [{ id: 'dev-1' }]
      const wrapper = shallowMount(DashboardView, {
        global: { stubs: { BaseCard: false } },
      })
      await wrapper
        .findComponent(SelectorJerarquicoDispositivo)
        .vm.$emit('seleccionar-nodo', 'node-total-planta')
      await flushPromises()
      return wrapper
    }

    /** Cambia la planta de la ruta por el router mockeado (el objeto reactivo, no `paramsMock`). */
    async function cambiarPlanta(plantaId: string) {
      const { useRouter } = await import('vue-router')
      useRouter().replace({ name: 'planta', params: { plantaId } })
      await flushPromises()
    }

    it('con el flag por defecto no pide el estado ni monta la tarjeta, tampoco al cambiar de planta (T5)', async () => {
      vi.stubEnv('VITE_FEATURE_TUYA_NOTIFICADOR', '')
      const wrapper = await montarEnModoNodo()

      expect(wrapper.find('[data-test="contenedor-nodo-resumen"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="contenedor-tuya-notificador"]').exists()).toBe(false)

      await cambiarPlanta('p2')

      expect(obtenerEstadoNotificador).not.toHaveBeenCalled()
    })

    it('con el flag en "true" pide el estado al montar y al cambiar de planta, y monta la tarjeta (T6)', async () => {
      vi.stubEnv('VITE_FEATURE_TUYA_NOTIFICADOR', 'true')
      const wrapper = await montarEnModoNodo()

      expect(obtenerEstadoNotificador).toHaveBeenCalledWith('p1')
      expect(wrapper.find('[data-test="contenedor-tuya-notificador"]').exists()).toBe(true)

      await cambiarPlanta('p2')

      expect(obtenerEstadoNotificador).toHaveBeenLastCalledWith('p2')
    })
  })
})
