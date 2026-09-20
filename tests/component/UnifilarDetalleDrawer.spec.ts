import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import UnifilarDetalleDrawer from '@/features/unifilar/components/UnifilarDetalleDrawer.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'
import {
  analiticaSinDatos,
  analiticaValida,
  dispositivoValido,
  lecturaInstantanea,
  telemetriaLatest,
} from '../fixtures'

describe('features/telemetria/components/unifilar/UnifilarDetalleDrawer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('no renderiza nada si no hay ningún nodo seleccionado', () => {
    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(false)
  })

  it('renderiza información nominal del nodo trafo', () => {
    const unifilarStore = useUnifilarStore()
    unifilarStore.seleccionarNodo('trafo')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Transformador Principal TR-01')
    expect(wrapper.text()).toContain('1000 kVA')
  })

  it('renderiza telemetría en vivo con potencia activa, aparente, desbalance y fases R-S-T', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = telemetriaLatest

    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.text()).toContain('Q01')
    expect(wrapper.text()).toContain('Stream Activo')
    expect(wrapper.text()).toContain('755.0 W')
    expect(wrapper.text()).toContain('Fase R')
    expect(wrapper.text()).toContain('Fase S')
    expect(wrapper.text()).toContain('Fase T')
  })

  it('emite evento close al hacer clic en el botón de cierre', async () => {
    const unifilarStore = useUnifilarStore()
    unifilarStore.seleccionarNodo('tgbt')

    const wrapper = mount(UnifilarDetalleDrawer)
    const btnCerrar = wrapper.find('[data-test="btn-cerrar-drawer"]')
    await btnCerrar.trigger('click')

    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('advierte cuando el interruptor está abierto (circuito seccionado)', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = telemetriaLatest

    unifilarStore.alternarEstadoInterruptorAlimentador('alim-01')
    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.text()).toContain('Interruptor Abierto')
  })

  it('renderiza compensación sugerida y desbalance desde el bloque analítica del backend', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = {
      ...telemetriaLatest,
      instantanea: {
        ...lecturaInstantanea,
        analitica: analiticaValida,
      },
    }

    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.text()).toContain('50.00 kVAR')
    expect(wrapper.text()).toContain('1.5%')
  })

  it('usa qc (potencia_reactiva_a_compensar_kvar) y omite penalización cuando el backend no la envía', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = {
      ...telemetriaLatest,
      instantanea: {
        ...lecturaInstantanea,
        analitica: {
          ...analiticaValida,
          banco_sugerido_kvar: null,
          penalizacion_estimada_ars: null,
        },
      },
    }

    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.find('[data-test="badge-compensacion-unifilar"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Instalar banco de capacitores local de al menos')
    expect(wrapper.text()).not.toContain('Penalización estimada')
  })

  it('resalta en rojo la carga del calibre por encima del 100% y en ámbar el desbalance mayor al 10%', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = {
      ...telemetriaLatest,
      instantanea: {
        ...lecturaInstantanea,
        fase_r: { ...lecturaInstantanea.fase_r, current_A: 900 },
        fase_s: { ...lecturaInstantanea.fase_s, current_A: 900 },
        fase_t: { ...lecturaInstantanea.fase_t, current_A: 900 },
        analitica: { ...analiticaValida, desbalance_corriente_porcentaje: 15 },
      },
    }

    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    const tiles = wrapper.findAll('p.font-mono.font-bold')
    const cargaTile = tiles.find((t) => t.text().includes('%') && t.text() !== '15.0%')
    expect(cargaTile?.classes()).toContain('text-red-400')
    const desbalanceTile = tiles.find((t) => t.text() === '15.0%')
    expect(desbalanceTile?.classes()).toContain('text-amber-400')
  })

  it('marca en verde el factor de potencia cuando está por encima del umbral óptimo', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = {
      ...telemetriaLatest,
      instantanea: { ...lecturaInstantanea, factor_potencia_total: 0.99 },
    }

    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    const tiles = wrapper.findAll('p.font-mono.font-bold')
    const fpTile = tiles.find((t) => t.text().includes('0.99'))
    expect(fpTile?.classes()).toContain('text-emerald-400')
  })

  it('se abstiene igual que el backend cuando la analítica viene sin datos', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = {
      ...telemetriaLatest,
      instantanea: {
        ...lecturaInstantanea,
        potencia_aparente_total_VA: null,
        factor_potencia_total: 0.65,
        analitica: analiticaSinDatos,
      },
    }

    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    // Sin dimensionamiento del backend no se sugiere ningún banco de capacitores,
    // aunque el FP medido (0.65) esté muy por debajo de 0.95.
    expect(wrapper.find('[data-test="badge-compensacion-unifilar"]').exists()).toBe(false)
    // Sin desbalance medible no se inventa un porcentaje (antes salía un 170% absurdo)
    // y sin S del backend no se deriva con hypot(P,Q).
    expect(wrapper.text()).toContain('Desbalance (IEC)—')
    expect(wrapper.text()).toContain('Potencia Aparente—')
  })

  it('renderiza especificaciones de ingeniería de metadatos_placa e interruptor_cabecera de un nodo real', async () => {
    const unifilarStore = useUnifilarStore()
    const nodosReales = [
      {
        id: 'nodo-tgbt-usina',
        parent_id: null,
        nombre: 'TGBT Usina',
        tipo: 'tgbt' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: false,
        es_pasante: false,
        orden: 1,
        metadatos_placa: {
          corriente_barra_a: 1600,
          icw_ka: 50,
          proteccion_in_a: 1600,
        },
        interruptor_cabecera: {
          tag: 'Q0-USINA',
          tipo: 'ACB',
          in_a: 1600,
          icu_ka: 65,
          estado: 'cerrado',
        },
      },
    ]

    await unifilarStore.inicializarConNodos('planta-durax', nodosReales, [])
    unifilarStore.seleccionarNodo('nodo-tgbt-usina')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('TGBT Usina')
    expect(wrapper.text()).toContain('Corriente de Barra')
    expect(wrapper.text()).toContain('1600 A')
    expect(wrapper.text()).toContain('Icw (1s)')
    expect(wrapper.text()).toContain('50 kA')
    expect(wrapper.text()).toContain('Interruptor Cabecera')
    expect(wrapper.text()).toContain('Q0-USINA')
  })
})
