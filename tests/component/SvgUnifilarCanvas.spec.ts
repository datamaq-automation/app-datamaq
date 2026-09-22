import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import SvgUnifilarCanvas from '@/features/unifilar/components/SvgUnifilarCanvas.vue'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'

describe('features/telemetria/components/unifilar/SvgUnifilarCanvas', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
  })

  it('renderiza la topología eléctrica completa en SVG', () => {
    const store = useUnifilarStore()
    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
        nodoSeleccionadoId: null,
      },
    })

    expect(wrapper.find('[data-test="svg-unifilar-canvas"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Acometida Red Externa MT')
    expect(wrapper.text()).toContain('TR-01')
    expect(wrapper.text()).toContain('Dyn11')
    expect(wrapper.text()).toContain('1000 kVA')
    expect(wrapper.text()).toContain('TGBT-PPAL')
    expect(wrapper.text()).toContain('150 kVAr')
    expect(wrapper.text()).toContain('TS-PROD')
    expect(wrapper.text()).toContain('TS-COMP')
  })

  it('emite select-node al hacer clic en un elemento del diagrama', async () => {
    const store = useUnifilarStore()
    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    // Clic en transformador
    const trafoEl = wrapper.findComponent({ name: 'SimboloTrafo' })
    expect(trafoEl.exists()).toBe(true)
    await trafoEl.trigger('click')
    expect(wrapper.emitted('select-node')).toBeTruthy()
    expect(wrapper.emitted('select-node')?.[0]).toEqual(['trafo'])
  })

  it('emite select-node al hacer clic en acometida, TGBT, capacitor y alimentadores', async () => {
    const store = useUnifilarStore()
    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    await wrapper.findComponent({ name: 'SimboloAcometidaMT' }).trigger('click')
    expect(wrapper.emitted('select-node')?.at(-1)).toEqual(['acometida'])

    await wrapper.findComponent({ name: 'SimboloInterruptor' }).trigger('click')
    expect(wrapper.emitted('select-node')?.at(-1)).toEqual(['tgbt'])

    await wrapper.findComponent({ name: 'SimboloBarraColectora' }).trigger('click')
    expect(wrapper.emitted('select-node')?.at(-1)).toEqual(['tgbt'])

    await wrapper.findComponent({ name: 'SimboloCapacitor' }).trigger('click')
    expect(wrapper.emitted('select-node')?.at(-1)).toEqual(['capacitor'])

    const nodoAlimentador = wrapper.findComponent({ name: 'NodoAlimentador' })
    expect(nodoAlimentador.exists()).toBe(true)
    await nodoAlimentador.trigger('click')
    expect(wrapper.emitted('select-node')?.at(-1)).toEqual([
      store.alimentadoresConTelemetria[0]?.id,
    ])
  })

  it('soporta pan (arrastre) con mousedown/mousemove/mouseup sobre el SVG', async () => {
    const store = useUnifilarStore()
    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    const svg = wrapper.find('[data-test="svg-unifilar-canvas"]')

    await svg.trigger('mousedown', { clientX: 100, clientY: 100 })
    expect(svg.classes()).toContain('cursor-grabbing')

    await svg.trigger('mousemove', { clientX: 120, clientY: 130 })

    await svg.trigger('mouseup')
    expect(svg.classes()).toContain('cursor-grab')
  })

  it('finaliza el arrastre al salir del SVG con mouseleave', async () => {
    const store = useUnifilarStore()
    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    const svg = wrapper.find('[data-test="svg-unifilar-canvas"]')

    await svg.trigger('mousedown', { clientX: 50, clientY: 50 })
    expect(svg.classes()).toContain('cursor-grabbing')

    await svg.trigger('mouseleave')
    expect(svg.classes()).toContain('cursor-grab')
  })

  it('hace zoom con la rueda del mouse sobre el SVG', async () => {
    const store = useUnifilarStore()
    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    const svg = wrapper.find('[data-test="svg-unifilar-canvas"]')
    const viewBoxAntes = svg.attributes('viewBox')

    await svg.trigger('wheel', { deltaY: -100 })

    expect(svg.attributes('viewBox')).not.toBe(viewBoxAntes)
  })

  it('expone zoomIn, zoomOut y resetView vía defineExpose', async () => {
    const store = useUnifilarStore()
    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    const svg = wrapper.find('[data-test="svg-unifilar-canvas"]')
    const viewBoxInicial = svg.attributes('viewBox')

    expect(typeof wrapper.vm.zoomIn).toBe('function')
    expect(typeof wrapper.vm.zoomOut).toBe('function')
    expect(typeof wrapper.vm.resetView).toBe('function')

    wrapper.vm.zoomIn()
    await wrapper.vm.$nextTick()
    expect(svg.attributes('viewBox')).not.toBe(viewBoxInicial)

    wrapper.vm.zoomOut()
    await wrapper.vm.$nextTick()

    wrapper.vm.resetView()
    await wrapper.vm.$nextTick()
    // resetView() devuelve a vista completa (zoom 1): minX=0, minY=0, width=baseWidth, height=baseHeight
    expect(svg.attributes('viewBox')).toBe('0 0 1100 680')
  })

  it('renderiza nodos dinámicos y enlaces cuando layout2D tiene nodos reales', async () => {
    const store = useUnifilarStore()
    const nodosReales = [
      {
        id: 'acometida-real',
        parent_id: null,
        nombre: 'Acometida Real MT',
        tipo: 'acometida' as const,
        nivel_tension: 'MT' as const,
        device_id: null,
        es_virtual: true,
        orden: 0,
      },
      {
        id: 'trafo-real-1',
        parent_id: 'acometida-real',
        nombre: 'Trafo Real 1',
        tipo: 'transformador' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: true,
        orden: 1,
      },
      {
        id: 'tgbt-real-1',
        parent_id: 'trafo-real-1',
        nombre: 'TGBT Real 1',
        tipo: 'tgbt' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: true,
        orden: 2,
      },
    ]

    await store.inicializarConNodos('planta-real', nodosReales, [])

    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    const nodosDinamicos = wrapper.findAll('[data-test="nodo-unifilar-dinamico"]')
    expect(nodosDinamicos.length).toBe(3)

    const enlacesDinamicos = wrapper.findAll('[data-test="enlace-unifilar-dinamico"]')
    expect(enlacesDinamicos.length).toBe(2)

    // Al hacer clic en un nodo dinámico, emite select-node
    await nodosDinamicos[1]!.trigger('click')
    expect(wrapper.emitted('select-node')?.at(-1)).toEqual(['trafo-real-1'])
  })

  it('renderiza interruptor de cabecera y trafo pasante en topología dinámica', async () => {
    const store = useUnifilarStore()
    const nodosReales = [
      {
        id: 'nodo-acometida',
        parent_id: null,
        nombre: 'Acometida MT',
        tipo: 'acometida' as const,
        nivel_tension: 'MT' as const,
        device_id: null,
        es_virtual: true,
        es_pasante: false,
        orden: 0,
        coordenadas: { x: 200, y: 50, ancho: 160, orientacion: null },
      },
      {
        id: 'nodo-trafo',
        parent_id: 'nodo-acometida',
        nombre: 'Trafo 1000 kVA',
        tipo: 'transformador' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: true,
        es_pasante: true,
        orden: 1,
        coordenadas: { x: 200, y: 140, ancho: null, orientacion: null },
        metadatos_placa: {
          potencia_nominal_kva: 1000,
          relacion_tension_kv: '13.2 / 0.4 kV',
        },
      },
      {
        id: 'nodo-tgbt',
        parent_id: 'nodo-trafo',
        nombre: 'TGBT Usina',
        tipo: 'tgbt' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: false,
        es_pasante: false,
        orden: 2,
        coordenadas: { x: 200, y: 260, ancho: 200, orientacion: 'horizontal' as const },
        interruptor_cabecera: {
          tag: 'Q0-USINA',
          tipo: 'ACB',
          in_a: 1600,
          estado: 'cerrado',
        },
      },
    ]

    await store.inicializarConNodos('planta-real-v2', nodosReales, [])

    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    // Debe renderizar el interruptor de cabecera con su tag Q0-USINA
    const interruptor = wrapper.find('[data-test="interruptor-cabecera-nodo"]')
    expect(interruptor.exists()).toBe(true)
    expect(wrapper.text()).toContain('Q0-USINA')

    // Al hacer click en el interruptor de cabecera emite la selección del nodo correspondiente
    await interruptor.trigger('click')
    expect(wrapper.emitted('select-node')?.at(-1)).toEqual(['nodo-tgbt'])
  })

  it('un transformador real sin metadatos_placa no filtra Dyn11/1000 kVA del fixture', async () => {
    const store = useUnifilarStore()
    await store.inicializarConNodos('planta-fuga-trafo', [
      {
        id: 'nodo-trafo-sin-placa',
        parent_id: null,
        nombre: 'Trafo Sin Placa',
        tipo: 'transformador' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: false,
        es_pasante: false,
        orden: 0,
      },
    ])

    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    expect(wrapper.text()).not.toContain('Dyn11')
    expect(wrapper.text()).not.toContain('1000 kVA')
  })

  it('una acometida real sin tension_nominal_V no filtra 13.2 kV del fixture', async () => {
    const store = useUnifilarStore()
    await store.inicializarConNodos('planta-fuga-acometida', [
      {
        id: 'nodo-acometida-sin-tension',
        parent_id: null,
        nombre: 'Acometida Sin Tensión',
        tipo: 'acometida' as const,
        nivel_tension: 'MT' as const,
        device_id: null,
        es_virtual: false,
        es_pasante: false,
        orden: 0,
      },
    ])

    const wrapper = mount(SvgUnifilarCanvas, {
      global: { plugins: [pinia] },
      props: {
        topologia: store.topologia,
        modo: 'potencia',
      },
    })

    expect(wrapper.text()).not.toContain('13.2 kV')
  })
})
