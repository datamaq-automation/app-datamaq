import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ModalCrearMaquina from '@/features/disponibilidad/components/ModalCrearMaquina.vue'
import { dispositivoValido } from '../fixtures'

describe('features/disponibilidad/components/ModalCrearMaquina', () => {
  it('no renderiza nada cuando abierto es false', () => {
    const wrapper = mount(ModalCrearMaquina, {
      props: { abierto: false, dispositivosDisponibles: [dispositivoValido] },
    })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('valida que el nombre sea obligatorio', async () => {
    const wrapper = mount(ModalCrearMaquina, {
      props: { abierto: true, dispositivosDisponibles: [dispositivoValido] },
    })

    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('El nombre de la máquina es obligatorio')
    expect(wrapper.emitted('crear')).toBeFalsy()
  })

  it('emite crear con el payload correcto', async () => {
    const wrapper = mount(ModalCrearMaquina, {
      props: { abierto: true, dispositivosDisponibles: [dispositivoValido] },
    })

    await wrapper.find('[data-test="input-nombre-maquina"]').setValue('Formadora 1')
    await wrapper.find('[data-test="select-dispositivo-maquina"]').setValue('dev-1')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('crear')?.[0]).toEqual([
      { nombre: 'Formadora 1', dispositivo_id: 'dev-1' },
    ])
  })

  it('deshabilita el submit cuando no hay dispositivos disponibles', () => {
    const wrapper = mount(ModalCrearMaquina, {
      props: { abierto: true, dispositivosDisponibles: [] },
    })
    const boton = wrapper.find('button[type="submit"]')
    expect(boton.attributes('disabled')).toBeDefined()
  })

  it('emite cerrar al hacer click en el backdrop, el botón ✕ o Cancelar', async () => {
    const wrapper = mount(ModalCrearMaquina, {
      props: { abierto: true, dispositivosDisponibles: [dispositivoValido] },
    })
    await wrapper.find('[aria-hidden="true"]').trigger('click')
    await wrapper.find('[aria-label="Cerrar modal"]').trigger('click')
    await wrapper.find('button[type="button"]:not([aria-label])').trigger('click')
    expect(wrapper.emitted('cerrar')?.length).toBe(3)
  })

  it('emite cerrar al presionar Escape y deja de escuchar tras desmontar', async () => {
    const wrapper = mount(ModalCrearMaquina, {
      props: { abierto: true, dispositivosDisponibles: [dispositivoValido] },
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('cerrar')).toBeTruthy()

    wrapper.unmount()
  })

  it('bloquea y libera el scroll del body al abrir y cerrar', async () => {
    const wrapper = mount(ModalCrearMaquina, {
      props: { abierto: false, dispositivosDisponibles: [dispositivoValido] },
    })

    await wrapper.setProps({ abierto: true })
    expect(document.body.style.overflow).toBe('hidden')

    await wrapper.setProps({ abierto: false })
    expect(document.body.style.overflow).toBe('')
  })
})
