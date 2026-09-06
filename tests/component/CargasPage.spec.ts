import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CargasPage from '@/app/views/CargasPage.vue'
import { useCargasStore } from '@/features/cargas/stores/cargas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { dispositivoValido } from '../fixtures'

describe('app/views/CargasPage.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('orquesta la carga inicial del catálogo y la selección del dispositivo', async () => {
    const dispositivosStore = useDispositivosStore()
    const cargasStore = useCargasStore()

    dispositivosStore.catalogo = [dispositivoValido]
    dispositivosStore.seleccionadoId = 'dev-1'

    const spyCargarTodo = vi.spyOn(cargasStore, 'cargarTodo').mockResolvedValue()

    const wrapper = mount(CargasPage)

    expect(wrapper.find('#selector-dispositivo').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'CargasView' }).exists()).toBe(true)
    expect(spyCargarTodo).toHaveBeenCalledWith('dev-1')
  })

  it('reacciona al cambio de dispositivo seleccionado', async () => {
    const dispositivosStore = useDispositivosStore()
    const cargasStore = useCargasStore()

    dispositivosStore.catalogo = [
      dispositivoValido,
      { ...dispositivoValido, id: 'dev-2', nombre: 'Medidor 2' },
    ]
    dispositivosStore.seleccionadoId = 'dev-1'

    const spyCargarTodo = vi.spyOn(cargasStore, 'cargarTodo').mockResolvedValue()

    mount(CargasPage)

    dispositivosStore.seleccionadoId = 'dev-2'
    await vi.waitFor(() => {
      expect(spyCargarTodo).toHaveBeenCalledWith('dev-2')
    })
  })
})
