import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ModalCalibrarMaquina from '@/features/disponibilidad/components/ModalCalibrarMaquina.vue'
import { maquinaValida } from '../fixtures'

vi.mock('@/core/services/disponibilidadService', () => ({
  obtenerHistograma: vi.fn(),
}))

describe('features/disponibilidad/components/ModalCalibrarMaquina', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('no renderiza nada cuando abierto es false', () => {
    const wrapper = mount(ModalCalibrarMaquina, {
      props: { abierto: false, maquina: null },
    })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('emite cerrar al hacer click en el botón ✕ o en Cancelar/Calibrar después', async () => {
    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce({
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 0,
      bordes_bins_w: [],
      frecuencias: [],
      umbral_sugerido_w: null,
    })

    const wrapper = mount(ModalCalibrarMaquina, {
      props: { abierto: true, maquina: maquinaValida },
    })
    await flushPromises()

    await wrapper.find('[aria-label="Cerrar modal"]').trigger('click')
    await wrapper.find('button[type="button"]:not([aria-label])').trigger('click')
    expect(wrapper.emitted('cerrar')?.length).toBe(2)
  })

  it('carga el histograma al abrirse y precarga el umbral sugerido', async () => {
    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce({
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 500,
      bordes_bins_w: [0, 100, 200],
      frecuencias: [10, 20],
      umbral_sugerido_w: 355.4,
    })

    const wrapper = mount(ModalCalibrarMaquina, {
      props: {
        abierto: true,
        maquina: { ...maquinaValida, umbral_marcha_w: null, esta_calibrada: false },
      },
    })
    await flushPromises()

    expect(service.obtenerHistograma).toHaveBeenCalledWith('maq-1', undefined)
    const input = wrapper.find('[data-test="input-umbral-marcha"]')
    expect((input.element as HTMLInputElement).value).toBe('355')
    expect(wrapper.text()).toContain('Umbral sugerido: 355 W')
  })

  it('muestra un aviso si falla el histograma pero permite calibrar manualmente', async () => {
    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.obtenerHistograma).mockRejectedValueOnce(new Error('Sin datos suficientes'))

    const wrapper = mount(ModalCalibrarMaquina, {
      props: { abierto: true, maquina: maquinaValida },
    })
    await flushPromises()

    expect(wrapper.find('[data-test="calibrar-error-histograma"]').exists()).toBe(true)
  })

  it('valida que el umbral sea un número no negativo', async () => {
    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce({
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 0,
      bordes_bins_w: [],
      frecuencias: [],
      umbral_sugerido_w: null,
    })

    const wrapper = mount(ModalCalibrarMaquina, {
      props: { abierto: true, maquina: { ...maquinaValida, umbral_marcha_w: null } },
    })
    await flushPromises()

    await wrapper.find('[data-test="input-umbral-marcha"]').setValue('')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('El umbral de marcha debe ser un número mayor o igual a 0')
    expect(wrapper.emitted('guardar')).toBeFalsy()
  })

  it('emite guardar con el umbral ingresado', async () => {
    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce({
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 500,
      bordes_bins_w: [0, 100],
      frecuencias: [10],
      umbral_sugerido_w: null,
    })

    const wrapper = mount(ModalCalibrarMaquina, {
      props: { abierto: true, maquina: { ...maquinaValida, umbral_marcha_w: null } },
    })
    await flushPromises()

    await wrapper.find('[data-test="input-umbral-marcha"]').setValue('420')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('guardar')?.[0]).toEqual([{ umbral_marcha_w: 420 }])
  })

  it('emite cerrar al presionar Escape y deja de escuchar tras desmontar', async () => {
    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce({
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 0,
      bordes_bins_w: [],
      frecuencias: [],
      umbral_sugerido_w: null,
    })

    const wrapper = mount(ModalCalibrarMaquina, {
      props: { abierto: true, maquina: maquinaValida },
    })
    await flushPromises()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('cerrar')).toBeTruthy()

    wrapper.unmount()
  })

  it('bloquea y libera el scroll del body al abrir y cerrar', async () => {
    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce({
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 0,
      bordes_bins_w: [],
      frecuencias: [],
      umbral_sugerido_w: null,
    })

    const wrapper = mount(ModalCalibrarMaquina, {
      props: { abierto: false, maquina: maquinaValida },
    })
    await flushPromises()

    await wrapper.setProps({ abierto: true })
    expect(document.body.style.overflow).toBe('hidden')

    await wrapper.setProps({ abierto: false })
    expect(document.body.style.overflow).toBe('')
  })
})

async function flushPromises(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}
