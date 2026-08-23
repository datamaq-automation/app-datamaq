import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import UnifilarView from '@/features/telemetria/views/UnifilarView.vue'
import { dispositivoValido } from '../fixtures'

describe('features/telemetria/views/UnifilarView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renderiza la cabecera, niveles de potencia y badge de topología', () => {
    const wrapper = mount(UnifilarView)
    expect(wrapper.find('[data-test="vista-unifilar"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Diagrama Unifilar Eléctrico')
    expect(wrapper.text()).toContain('Acometida Media Tensión (13.2 kV)')
    expect(wrapper.text()).toContain('Transformador Principal (13.2 kV / 380 V)')
    expect(wrapper.text()).toContain('TGBT-01')
    expect(wrapper.text()).toContain('TGBT-02')
    expect(wrapper.text()).toContain('TGBT-03')
  })

  it('muestra el dispositivo activo cuando está seleccionado en el store', () => {
    const dispStore = useDispositivosStore()
    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id

    const wrapper = mount(UnifilarView)
    expect(wrapper.text()).toContain(dispositivoValido.nombre)
  })
})
