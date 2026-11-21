import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { MaquinaInferida } from '@/core/types/maquina'
import ModalConfirmarMaquinaInferida from '@/features/maquinas/components/ModalConfirmarMaquinaInferida.vue'

const maquinaInferidaMock: MaquinaInferida = {
  id: 'inf-90',
  dispositivo_id: 'dev-tgbt-arriba',
  nombre: 'UPP ~90.7 kW TGBT Arriba',
  potencia_w: 90700,
  dispersion_w: 1500,
  origen: 'INFERIDA',
  confianza: 'alta',
  muestras: 52,
}

describe('ModalConfirmarMaquinaInferida.vue', () => {
  it('no se renderiza si abierto es false', () => {
    const wrapper = mount(ModalConfirmarMaquinaInferida, {
      props: {
        abierto: false,
        maquina: maquinaInferidaMock,
      },
    })

    expect(wrapper.find('[data-test="modal-confirmar-maquina-inferida"]').exists()).toBe(false)
  })

  it('muestra las métricas detectadas y pre-carga el formulario', () => {
    const wrapper = mount(ModalConfirmarMaquinaInferida, {
      props: {
        abierto: true,
        maquina: maquinaInferidaMock,
      },
    })

    expect(wrapper.find('[data-test="modal-confirmar-maquina-inferida"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="info-potencia"]').text()).toBe('90.7 kW')
    expect(wrapper.find('[data-test="info-dispersion"]').text()).toBe('±1.5 kW')
    expect(wrapper.find('[data-test="info-muestras"]').text()).toBe('52')

    const inputNombre = wrapper.find<HTMLInputElement>(
      '[data-test="input-nombre-maquina-inferida"]',
    )
    expect(inputNombre.element.value).toBe('UPP ~90.7 kW TGBT Arriba')

    const inputUmbral = wrapper.find<HTMLInputElement>('[data-test="input-umbral-marcha-inferida"]')
    // 90700 * 0.75 = 68025
    expect(inputUmbral.element.value).toBe('68025')
  })

  it('permite renombrar y emitir la confirmación', async () => {
    const wrapper = mount(ModalConfirmarMaquinaInferida, {
      props: {
        abierto: true,
        maquina: maquinaInferidaMock,
      },
    })

    const inputNombre = wrapper.find('[data-test="input-nombre-maquina-inferida"]')
    await inputNombre.setValue('Pulper N° 1 Planta Garín')

    const inputUmbral = wrapper.find('[data-test="input-umbral-marcha-inferida"]')
    await inputUmbral.setValue('75000')

    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('confirmar')).toBeTruthy()
    expect(wrapper.emitted('confirmar')![0]).toEqual([
      {
        id: 'inf-90',
        nombre: 'Pulper N° 1 Planta Garín',
        umbral_marcha_w: 75000,
      },
    ])
  })

  it('valida que el nombre no esté en blanco', async () => {
    const wrapper = mount(ModalConfirmarMaquinaInferida, {
      props: {
        abierto: true,
        maquina: maquinaInferidaMock,
      },
    })

    const inputNombre = wrapper.find('[data-test="input-nombre-maquina-inferida"]')
    await inputNombre.setValue('   ')

    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('confirmar')).toBeFalsy()
    expect(wrapper.find('[data-test="error-validacion"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="error-validacion"]').text()).toContain(
      'El nombre de la máquina no puede estar vacío.',
    )
  })

  it('emite evento cerrar al presionar Cancelar o la X', async () => {
    const wrapper = mount(ModalConfirmarMaquinaInferida, {
      props: {
        abierto: true,
        maquina: maquinaInferidaMock,
      },
    })

    await wrapper.find('[data-test="btn-cancelar-confirmacion"]').trigger('click')
    expect(wrapper.emitted('cerrar')).toBeTruthy()

    await wrapper.find('button[aria-label="Cerrar modal"]').trigger('click')
    expect(wrapper.emitted('cerrar')?.length).toBe(2)
  })
})
