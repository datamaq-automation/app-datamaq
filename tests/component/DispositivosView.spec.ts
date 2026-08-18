import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { listarDispositivos, listarPlantas } from '@/core/services/telemetry'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import DispositivosView from '@/features/telemetria/views/DispositivosView.vue'
import { dispositivoValido, plantaValida } from '../fixtures'

vi.mock('@/core/services/telemetry', () => ({
  listarDispositivos: vi.fn(),
  listarPlantas: vi.fn(),
}))

const pushMock = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}))

const listarMock = vi.mocked(listarDispositivos)
const plantasMock = vi.mocked(listarPlantas)

describe('features/telemetria/views/DispositivosView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    listarMock.mockReset()
    plantasMock.mockReset()
    pushMock.mockReset()
  })

  it('carga plantas y dispositivos y renderiza el catálogo', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([dispositivoValido])
    const wrapper = mount(DispositivosView)
    await flushPromises()
    expect(plantasMock).toHaveBeenCalledTimes(1)
    expect(listarMock).toHaveBeenCalledWith(undefined)
    expect(wrapper.text()).toContain(dispositivoValido.nombre)
    expect(wrapper.text()).toContain(plantaValida.nombre)
  })

  it('filtra por planta al cambiar el selector', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([dispositivoValido])
    const wrapper = mount(DispositivosView)
    await flushPromises()
    listarMock.mockClear()
    await wrapper.find('#filtro-planta').setValue('planta-1')
    expect(listarMock).toHaveBeenCalledWith('planta-1')
  })

  it('fija la selección y navega al dashboard al elegir un dispositivo', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([dispositivoValido])
    const wrapper = mount(DispositivosView)
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    expect(useDispositivosStore().seleccionadoId).toBe('dev-1')
    expect(pushMock).toHaveBeenCalledWith({ name: 'dashboard' })
  })
})
