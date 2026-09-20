import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'
import { dispositivoValido, telemetriaLatest } from '../fixtures'

describe('features/unifilar/stores/unifilar', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('inicializa la topología con transformador Dyn11, barra TGBT y alimentadores', () => {
    const store = useUnifilarStore()
    expect(store.topologia.trafo.grupo_conexion).toBe('Dyn11')
    expect(store.topologia.trafo.potencia_kVA).toBe(1000)
    expect(store.topologia.tgbt.tag).toBe('TGBT-PPAL')
    expect(store.topologia.alimentadores.length).toBe(4)
    expect(store.modoVisualizacion).toBe('potencia')
    expect(store.nodoSeleccionadoId).toBeNull()
  })

  it('permite cambiar el modo de visualización', () => {
    const store = useUnifilarStore()
    store.setModoVisualizacion('calidad')
    expect(store.modoVisualizacion).toBe('calidad')
    store.setModoVisualizacion('esquematico')
    expect(store.modoVisualizacion).toBe('esquematico')
  })

  it('permite seleccionar nodos (acometida, trafo, tgbt, capacitor y alimentadores)', () => {
    const store = useUnifilarStore()
    store.seleccionarNodo('acometida')
    expect(store.nodoSeleccionado?.tipo).toBe('acometida')
    expect(store.nodoSeleccionado?.titulo).toContain('Acometida Media Tensión')

    store.seleccionarNodo('trafo')
    expect(store.nodoSeleccionado?.tipo).toBe('transformador')
    expect(store.nodoSeleccionado?.subtitulo).toContain('Dyn11')

    store.seleccionarNodo('tgbt')
    expect(store.nodoSeleccionado?.tipo).toBe('tgbt')
    expect(store.nodoSeleccionado?.titulo).toContain('TGBT-PPAL')

    store.seleccionarNodo('capacitor')
    expect(store.nodoSeleccionado?.tipo).toBe('capacitor')
    expect(store.nodoSeleccionado?.subtitulo).toContain('150 kVAr')

    store.seleccionarNodo('alim-01')
    expect(store.nodoSeleccionado?.tipo).toBe('seccional')
    expect(store.nodoSeleccionado?.titulo).toContain('Q01')
  })

  it('vincula telemetría en vivo cuando hay un dispositivo seleccionado', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = telemetriaLatest

    const alims = unifilarStore.alimentadoresConTelemetria
    expect(alims[0]?.dispositivo_asociado?.id).toBe(dispositivoValido.id)
    expect(alims[0]?.telemetria_en_vivo?.device_id).toBe(telemetriaLatest.device_id)
  })

  it('permite alternar el estado del interruptor de un alimentador', () => {
    const store = useUnifilarStore()
    expect(store.topologia.alimentadores[0]?.estado_interruptor).toBe('cerrado')
    store.alternarEstadoInterruptorAlimentador('alim-01')
    expect(store.topologia.alimentadores[0]?.estado_interruptor).toBe('abierto')
    store.alternarEstadoInterruptorAlimentador('alim-01')
    expect(store.topologia.alimentadores[0]?.estado_interruptor).toBe('cerrado')
  })

  it('permite asociar un dispositivo específico a cualquier alimentador', () => {
    const store = useUnifilarStore()
    store.asociarDispositivoAlimentador('alim-02', 'dev-custom-99')
    const alim2 = store.topologia.alimentadores.find((a) => a.id === 'alim-02')
    expect(alim2?.device_uid).toBe('dev-custom-99')

    store.asociarDispositivoAlimentador('alim-02', null)
    expect(alim2?.device_uid).toBeNull()
  })

  it('calcula métricas de carga de subestación cuando hay telemetría activa', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = telemetriaLatest

    expect(unifilarStore.potenciaActivaTotalPlantaW).toBe(755)
    expect(unifilarStore.cargaTrafoPorcentaje).toBeGreaterThan(0)
    expect(unifilarStore.cargaBarraPorcentaje).toBeGreaterThan(0)

    unifilarStore.seleccionarNodo('trafo')
    const datosTrafo = unifilarStore.nodoSeleccionado?.datos
    expect(datosTrafo?.some((d) => d.etiqueta.includes('Carga Estimada'))).toBe(true)

    unifilarStore.seleccionarNodo('tgbt')
    const datosTgbt = unifilarStore.nodoSeleccionado?.datos
    expect(datosTgbt?.some((d) => d.etiqueta.includes('Demanda Activa'))).toBe(true)
  })

  it('cargarTopologiaReal activa topologiaConfigurada y calcula layout2D cuando hay nodos', async () => {
    const unifilarStore = useUnifilarStore()
    const nodosReales = [
      {
        id: 'acometida-1',
        parent_id: null,
        nombre: 'Acometida Real MT',
        tipo: 'acometida' as const,
        nivel_tension: 'MT' as const,
        device_id: null,
        es_virtual: true,
        orden: 0,
      },
      {
        id: 'trafo-1',
        parent_id: 'acometida-1',
        nombre: 'Trafo Real 1',
        tipo: 'transformador' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: true,
        orden: 1,
      },
    ]

    await unifilarStore.inicializarConNodos('planta-1', nodosReales, [])

    expect(unifilarStore.topologiaConfigurada).toBe(true)
    expect(unifilarStore.layout2D.nodos).toHaveLength(2)
    expect(unifilarStore.layout2D.enlaces).toHaveLength(1)
  })

  it('inicializarConNodos mantiene topologiaConfigurada en false si la lista de nodos está vacía', async () => {
    const unifilarStore = useUnifilarStore()
    await unifilarStore.inicializarConNodos('planta-1', [], [])

    expect(unifilarStore.topologiaConfigurada).toBe(false)
    expect(unifilarStore.layout2D.nodos).toHaveLength(0)
  })
})
