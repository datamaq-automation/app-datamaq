import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useUnifilarStore } from '@/features/telemetria/stores/unifilar'
import UnifilarView from '@/features/telemetria/views/UnifilarView.vue'
import { dispositivoValido } from '../fixtures'

describe('features/telemetria/views/UnifilarView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renderiza la cabecera, toolbar de modos y lienzo vectorial SVG', () => {
    const wrapper = mount(UnifilarView)
    expect(wrapper.find('[data-test="vista-unifilar"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Diagrama Unifilar Eléctrico')
    expect(wrapper.text()).toContain('IEC 60617 / 61439')
    expect(wrapper.find('[data-test="unifilar-toolbar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="svg-unifilar-canvas"]').exists()).toBe(true)
  })

  it('muestra el dispositivo activo cuando está seleccionado en el store', () => {
    const dispStore = useDispositivosStore()
    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id

    const wrapper = mount(UnifilarView)
    expect(wrapper.text()).toContain(dispositivoValido.nombre)
  })

  it('permite cambiar modos de visualización desde la toolbar', async () => {
    const wrapper = mount(UnifilarView)
    const unifilarStore = useUnifilarStore()

    const btnCalidad = wrapper.find('[data-test="btn-modo-calidad"]')
    expect(btnCalidad.exists()).toBe(true)
    await btnCalidad.trigger('click')
    expect(unifilarStore.modoVisualizacion).toBe('calidad')

    const btnEsquematico = wrapper.find('[data-test="btn-modo-esquematico"]')
    expect(btnEsquematico.exists()).toBe(true)
    await btnEsquematico.trigger('click')
    expect(unifilarStore.modoVisualizacion).toBe('esquematico')
  })

  it('activa controles de zoom y centrado desde la toolbar', async () => {
    const wrapper = mount(UnifilarView)

    await wrapper.find('[data-test="btn-zoom-in"]').trigger('click')
    await wrapper.find('[data-test="btn-zoom-out"]').trigger('click')
    await wrapper.find('[data-test="btn-reset-view"]').trigger('click')
  })

  it('despliega el drawer lateral al seleccionar un nodo y permite cerrarlo', async () => {
    const wrapper = mount(UnifilarView)
    const unifilarStore = useUnifilarStore()

    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(false)

    unifilarStore.seleccionarNodo('trafo')
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Transformador Principal TR-01')

    const btnCerrar = wrapper.find('[data-test="btn-cerrar-drawer"]')
    expect(btnCerrar.exists()).toBe(true)
    await btnCerrar.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(false)
  })
})
