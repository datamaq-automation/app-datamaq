import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import UnifilarDetalleDrawer from '@/features/unifilar/components/UnifilarDetalleDrawer.vue'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'

describe('features/telemetria/components/unifilar/UnifilarDetalleDrawer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('no renderiza nada si no hay ningún nodo seleccionado', () => {
    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(false)
  })

  it('emite evento close al hacer clic en el botón de cierre', async () => {
    const unifilarStore = useUnifilarStore()
    await unifilarStore.inicializarConNodos('planta-1', [
      {
        id: 'node-tgbt',
        parent_id: null,
        nombre: 'TGBT Usina',
        tipo: 'tgbt' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: false,
        es_pasante: false,
        orden: 1,
      },
    ])
    unifilarStore.seleccionarNodo('node-tgbt')

    const wrapper = mount(UnifilarDetalleDrawer)
    const btnCerrar = wrapper.find('[data-test="btn-cerrar-drawer"]')
    expect(btnCerrar.exists()).toBe(true)
    await btnCerrar.trigger('click')

    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('renderiza especificaciones de ingeniería de metadatos_placa e interruptor_cabecera de un nodo real', async () => {
    const unifilarStore = useUnifilarStore()
    const nodosReales = [
      {
        id: 'node-tgbt-usina',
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
    unifilarStore.seleccionarNodo('node-tgbt-usina')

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

  it('renderiza el subtitulo con nivel de tensión y marca de pasante', async () => {
    const unifilarStore = useUnifilarStore()
    await unifilarStore.inicializarConNodos('planta-1', [
      {
        id: 'node-trafo',
        parent_id: null,
        nombre: 'Trafo Principal',
        tipo: 'transformador' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: true,
        es_pasante: true,
        orden: 1,
        metadatos_placa: {
          potencia_nominal_kva: 1000,
          relacion_tension_kv: '13.2 / 0.4 kV',
          vsc_porcentaje: 4,
          grupo_conexion: 'Dyn11',
        },
      },
    ])
    unifilarStore.seleccionarNodo('node-trafo')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.text()).toContain('Trafo Principal')
    expect(wrapper.text()).toContain('TRANSFORMADOR')
    expect(wrapper.text()).toContain('Pasante')
    expect(wrapper.text()).toContain('Potencia Nominal')
    expect(wrapper.text()).toContain('1000 kVA')
    expect(wrapper.text()).toContain('Grupo Conexión')
    expect(wrapper.text()).toContain('Dyn11')
  })
})

describe('UnifilarDetalleDrawer — criterios de nomenclatura', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('pasa al panel el nodo crudo del catálogo que ya tiene el store, sin pedirlo a la red', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const unifilarStore = useUnifilarStore()
    await unifilarStore.inicializarConNodos('planta-1', [
      {
        id: 'node-tgbt',
        parent_id: null,
        nombre: 'TGBT Usina',
        tipo: 'tgbt' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: false,
        es_pasante: false,
        orden: 1,
        categoria_uso: 'CALOR_PROCESO',
      },
    ])
    unifilarStore.seleccionarNodo('node-tgbt')

    const wrapper = mount(UnifilarDetalleDrawer)
    const panel = wrapper.find('[data-test="criterio-sector"]')
    expect(panel.exists()).toBe(true)
    expect(panel.text()).toContain('Calor de proceso')
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })
})
