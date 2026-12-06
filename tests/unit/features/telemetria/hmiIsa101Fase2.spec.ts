import { config, mount, shallowMount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import SparklineTendencia from '@/features/telemetria/components/SparklineTendencia.vue'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import NodoTelemetriaAgregada from '@/features/telemetria/components/NodoTelemetriaAgregada.vue'
import DashboardView from '@/features/telemetria/views/DashboardView.vue'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import type { NodoResumen } from '@/core/types/plantaUnifilar'
import { lecturaInstantanea } from '../../../fixtures'

// Mocks para montar DashboardView
const { paramsMock, queryMock } = vi.hoisted(() => ({
  paramsMock: { plantaId: 'planta-1' } as Record<string, string>,
  queryMock: {} as Record<string, string>,
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: paramsMock,
    query: queryMock,
  }),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}))

vi.mock('@/features/telemetria/composables/useSeleccionTelemetria', () => ({
  useSeleccionTelemetria: () => ({
    plantaIdReal: ref('planta-1'),
    dispositivoSeleccionadoId: ref('dev-1'),
    nodoSeleccionadoId: ref(null),
    seleccionarDispositivo: vi.fn(),
    seleccionarNodo: vi.fn(),
    irAPlantaActiva: vi.fn(),
  }),
}))

vi.mock('@/features/telemetria/composables/useTelemetryDashboard', () => ({
  useTelemetryDashboard: () => ({
    dispositivos: {
      catalogo: [{ id: 'dev-1', nombre: 'Analizador 1', fases_con_ti: 'RST' }],
      seleccionadoId: 'dev-1',
      seleccionado: { id: 'dev-1', nombre: 'Analizador 1', fases_con_ti: 'RST' },
      error: null,
    },
    telemetria: {
      conectado: true,
      conectando: false,
      desconectado: false,
      ultima: {
        instantanea: {
          registrado_en: '2026-11-15T10:00:00Z',
          potencia_activa_total_w: 15000,
          potencia_reactiva_total_var: 3000,
          factor_potencia_total: 0.98,
        },
        energia: null,
      },
      instantaneasAgrupadas: [],
      cargandoInstantaneas: false,
      errorInstantaneas: null,
      potenciaReferenciaInstantaneas: 50000,
      datosDesdeInstantaneas: null,
      energiasAgregadas: [],
      instantaneasHistograma: [],
      diagnosticoFasorial: null,
      error: null,
    },
    seleccionarDispositivo: vi.fn(),
    reconectar: vi.fn(),
    recargarTelemetria: vi.fn(),
  }),
}))

vi.mock('@/features/telemetria/composables/useTelemetriaNodo', () => ({
  useTelemetriaNodo: () => ({
    cargandoNodo: ref(false),
    errorNodo: ref<string | null>(null),
    resumenNodo: ref<NodoResumen | null>(null),
    lecturasNodo: ref([]),
    potenciaReferenciaNodo: ref(null),
    umbralPuntaNodo: ref(null),
    umbralFueraPuntaNodo: ref(null),
    datosDesdeNodo: ref(null),
    nombreNodoSeleccionado: ref(''),
  }),
}))

vi.mock('@/features/telemetria/stores/jerarquiaDispositivos', () => ({
  useJerarquiaDispositivosStore: () => ({
    nodos: [],
    cargando: false,
    error: null,
    sinPlantasConfiguradas: false,
    cargarJerarquia: vi.fn().mockResolvedValue(undefined),
  }),
}))

vi.mock('@/features/telemetria/composables/useTuyaNotificador', () => ({
  useTuyaNotificador: () => ({
    habilitado: false,
    estado: null,
    cargando: false,
    error: null,
    cargar: vi.fn(),
    desconectarCarga: vi.fn(),
  }),
}))

describe('ANSI/ISA-101.01 HPHMI — Fase 2', () => {
  describe('SparklineTendencia.vue (Micro-tendencias en Tiempo Real)', () => {
    it('renderiza correctamente con una serie de valores numéricos', () => {
      const valores = [100, 105, 110, 108, 115, 120, 118, 125, 130, 128]
      const wrapper = mount(SparklineTendencia, {
        props: {
          valores,
          ancho: 80,
          alto: 20,
          etiqueta: 'Tendencia de potencia P (kW)',
        },
      })

      const svg = wrapper.find('[data-test="sparkline-tendencia"]')
      expect(svg.exists()).toBe(true)
      expect(svg.attributes('role')).toBe('img')
      expect(svg.attributes('aria-label')).toBe('Tendencia de potencia P (kW)')

      const trazo = wrapper.find('[data-test="sparkline-trazo"]')
      expect(trazo.exists()).toBe(true)
      expect(trazo.attributes('d')).toContain('M')
      expect(trazo.attributes('d')).toContain('L')

      const puntoFinal = wrapper.find('[data-test="sparkline-punto-final"]')
      expect(puntoFinal.exists()).toBe(true)
      expect(puntoFinal.attributes('r')).toBe('2.5')
    })

    it('limita la visualización a las últimas 20 muestras más recientes', () => {
      // 25 valores
      const valores = Array.from({ length: 25 }, (_, i) => i * 10)
      const wrapper = mount(SparklineTendencia, {
        props: { valores, ancho: 100, alto: 20 },
      })

      const trazo = wrapper.find('[data-test="sparkline-trazo"]')
      expect(trazo.exists()).toBe(true)
      // Debe contener 19 comandos 'L' (20 puntos: 1 M + 19 L)
      const matchesL = trazo.attributes('d')?.match(/L/g)
      expect(matchesL?.length).toBe(19)
    })

    it('maneja serie con un único punto sin trazo de línea pero con círculo', () => {
      const wrapper = mount(SparklineTendencia, {
        props: { valores: [42], ancho: 60, alto: 20 },
      })

      expect(wrapper.find('[data-test="sparkline-tendencia"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="sparkline-trazo"]').exists()).toBe(false)
      const punto = wrapper.find('[data-test="sparkline-punto-final"]')
      expect(punto.exists()).toBe(true)
      expect(punto.attributes('cx')).toBe('30')
      expect(punto.attributes('cy')).toBe('10')
    })

    it('no renderiza svg cuando la serie está vacía o contiene solo valores no numéricos', () => {
      const wrapperVacio = mount(SparklineTendencia, {
        props: { valores: [] },
      })
      expect(wrapperVacio.find('[data-test="sparkline-tendencia"]').exists()).toBe(false)

      const wrapperInvalido = mount(SparklineTendencia, {
        props: { valores: [NaN as unknown as number] },
      })
      expect(wrapperInvalido.find('[data-test="sparkline-tendencia"]').exists()).toBe(false)
    })
  })

  describe('Integración de Sparklines en PhaseReadingsTable.vue', () => {
    const instantaneaBase: LecturaInstantanea = {
      ...lecturaInstantanea,
      potencia_activa_total_W: 6600,
      potencia_reactiva_total_VAR: 1200,
      factor_potencia_total: 0.98,
    }

    it('renderiza micro-tendencias de potencia total y factor de potencia', () => {
      const wrapper = mount(PhaseReadingsTable, {
        props: {
          instantanea: instantaneaBase,
          fasesConTi: 'RST',
          historialPotenciaActiva: [6000, 6200, 6400, 6600],
          historialFactorPotencia: [0.95, 0.96, 0.97, 0.98],
        },
      })

      const sparklinePotencia = wrapper.find('[data-test="sparkline-potencia-total"]')
      expect(sparklinePotencia.exists()).toBe(true)

      const sparklineCosPhi = wrapper.find('[data-test="sparkline-cosphi-total"]')
      expect(sparklineCosPhi.exists()).toBe(true)

      // El formateo de texto numérico se preserva
      expect(wrapper.get('[data-test="potencia-activa-total"]').text()).toContain('6.60 kW')
      expect(wrapper.get('[data-test="factor-potencia-total"]').text()).toContain('0.98')
    })
  })

  describe('Integración de Sparklines en NodoTelemetriaAgregada.vue', () => {
    const resumenNodoMock: NodoResumen = {
      planta_id: 'planta-1',
      nodo_id: 'n-subestacion-1',
      es_virtual: true,
      registrado_en: '2026-11-15T10:00:00Z',
      potencia_activa_total_w: 45000,
      potencia_reactiva_total_var: 10000,
      potencia_aparente_total_va: 46097,
      factor_desplazamiento_total: 0.97,
      dispositivos_ids: ['d1', 'd2'],
      dispositivos_sin_dato: [],
      agregado_por_fase: null,
      magnitud_tension_canonica: 'LINEA',
    }

    it('renderiza micro-tendencias en KPIs de nodo agregado', () => {
      const wrapper = mount(NodoTelemetriaAgregada, {
        props: {
          nombreNodo: 'Subestación Principal',
          resumenNodo: resumenNodoMock,
          historialPotencia: [40000, 42000, 44000, 45000],
          historialCosPhi: [0.95, 0.96, 0.97],
        },
      })

      expect(wrapper.find('[data-test="sparkline-potencia-nodo"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="sparkline-cosphi-nodo"]').exists()).toBe(true)

      expect(wrapper.get('[data-test="kpi-potencia-activa-nodo"]').text()).toBe('45.00 kW')
      expect(wrapper.get('[data-test="kpi-cos-phi-agregado"]').text()).toBe('0.97')
    })
  })

  describe('Navegación Jerárquica de 4 Niveles (ANSI/ISA-101.01 §1)', () => {
    config.global.stubs.DashboardSelectorNivelIsa101 = false
    config.global.stubs.DashboardAnalisisAvanzado = false
    config.global.stubs.DashboardModoNodo = false
    config.global.stubs.DashboardModoDispositivo = false
    it('renderiza selector de niveles con 4 pestañas operativas y vista integrada', () => {
      const wrapper = shallowMount(DashboardView)

      const selectorNiveles = wrapper.find('[data-test="selector-nivel-isa-101"]')
      expect(selectorNiveles.exists()).toBe(true)

      expect(wrapper.find('[data-test="tab-nivel-todos"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="tab-nivel-1"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="tab-nivel-2"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="tab-nivel-3"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="tab-nivel-4"]').exists()).toBe(true)

      // Vista inicial por defecto es 'todos'
      expect(wrapper.find('[data-test="tab-nivel-todos"]').attributes('aria-selected')).toBe('true')
      expect(wrapper.find('[data-test="indicador-nivel-activo"]').text()).toContain(
        'Vista Integrada Completa',
      )
    })

    it('conmuta entre niveles y actualiza la descripción operativa', async () => {
      const wrapper = shallowMount(DashboardView)

      // Cambiar a Nivel 1: Panorama
      await wrapper.find('[data-test="tab-nivel-1"]').trigger('click')
      expect(wrapper.find('[data-test="tab-nivel-1"]').attributes('aria-selected')).toBe('true')
      expect(wrapper.find('[data-test="tab-nivel-todos"]').attributes('aria-selected')).toBe(
        'false',
      )
      expect(wrapper.find('[data-test="indicador-nivel-activo"]').text()).toContain(
        'Nivel 1: Panorama Global de Planta',
      )

      // Cambiar a Nivel 2: Supervisión
      await wrapper.find('[data-test="tab-nivel-2"]').trigger('click')
      expect(wrapper.find('[data-test="tab-nivel-2"]').attributes('aria-selected')).toBe('true')
      expect(wrapper.find('[data-test="indicador-nivel-activo"]').text()).toContain(
        'Nivel 2: Supervisión por Centro de Carga',
      )

      // Cambiar a Nivel 3: Detalle de Equipo
      await wrapper.find('[data-test="tab-nivel-3"]').trigger('click')
      expect(wrapper.find('[data-test="tab-nivel-3"]').attributes('aria-selected')).toBe('true')
      expect(wrapper.find('[data-test="indicador-nivel-activo"]').text()).toContain(
        'Nivel 3: Detalle de Equipo',
      )

      // Cambiar a Nivel 4: Diagnóstico Especializado abre análisis avanzado automáticamente
      await wrapper.find('[data-test="tab-nivel-4"]').trigger('click')
      expect(wrapper.find('[data-test="tab-nivel-4"]').attributes('aria-selected')).toBe('true')
      expect(wrapper.find('[data-test="indicador-nivel-activo"]').text()).toContain(
        'Nivel 4: Diagnóstico Especializado',
      )
      const btnAnalisis = wrapper.find('[data-test="btn-toggle-analisis-avanzado"]')
      expect(btnAnalisis.attributes('aria-expanded')).toBe('true')
    })

    it('filtra la visibilidad de los bloques según el nivel operativo seleccionado', async () => {
      const wrapper = shallowMount(DashboardView)
      const estiloDisplay = (testId: string): string =>
        (wrapper.find(`[data-test="${testId}"]`).element as HTMLElement).style.display

      // En 'todos' los bloques primarios y avanzados están habilitados para visualización
      expect(estiloDisplay('contenedor-device-selector')).not.toBe('none')
      expect(estiloDisplay('contenedor-latest-reading')).not.toBe('none')
      expect(estiloDisplay('contenedor-power-chart')).not.toBe('none')
      expect(estiloDisplay('seccion-analisis-avanzado')).not.toBe('none')

      // En Nivel 1: Panorama
      await wrapper.find('[data-test="tab-nivel-1"]').trigger('click')
      expect(estiloDisplay('contenedor-device-selector')).not.toBe('none')
      expect(estiloDisplay('contenedor-latest-reading')).not.toBe('none')
      expect(estiloDisplay('contenedor-power-chart')).not.toBe('none')
      expect(estiloDisplay('seccion-analisis-avanzado')).toBe('none')

      // En Nivel 4: Diagnóstico Especializado
      await wrapper.find('[data-test="tab-nivel-4"]').trigger('click')
      expect(estiloDisplay('seccion-analisis-avanzado')).not.toBe('none')
      expect(estiloDisplay('contenedor-power-chart')).toBe('none')
    })
  })
})
