import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import LayoutView from '@/features/telemetria/views/LayoutView.vue'
import { dispositivoValido } from '../fixtures'

describe('features/telemetria/views/LayoutView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renderiza la cabecera, mapa de zonas y badge espacial', () => {
    const wrapper = mount(LayoutView)
    expect(wrapper.find('[data-test="vista-layout"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Layout de Planta')
    expect(wrapper.text()).toContain('ZONA A')
    expect(wrapper.text()).toContain('Nave de Inyección y Moldeo')
    expect(wrapper.text()).toContain('ZONA B')
    expect(wrapper.text()).toContain('Sala de Compresores y Neumática')
    expect(wrapper.text()).toContain('ZONA C')
    expect(wrapper.text()).toContain('Subestación Transformadora y TGBT')
  })

  it('muestra el conteo de dispositivos activos en planta', () => {
    const dispStore = useDispositivosStore()
    dispStore.catalogo = [dispositivoValido]

    const wrapper = mount(LayoutView)
    expect(wrapper.text()).toContain('1 activos')
  })
})
