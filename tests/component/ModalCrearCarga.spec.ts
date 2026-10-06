import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import ModalCrearCarga from '@/features/analisis-cargas/components/ModalCrearCarga.vue'

describe('features/analisis-cargas/components/ModalCrearCarga.vue', () => {
  let originalOverflow: string

  beforeEach(() => {
    originalOverflow = document.body.style.overflow
  })

  afterEach(() => {
    document.body.style.overflow = originalOverflow
  })

  it('no renderiza nada cuando abierto es false', () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: false,
        deviceId: 'dev-001',
      },
    })

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('bloquea y libera el scroll del body al abrir y cerrar', async () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: false,
        deviceId: 'dev-001',
      },
    })

    await wrapper.setProps({ abierto: true })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Nueva Carga en Catálogo')
    expect(document.body.style.overflow).toBe('hidden')

    await wrapper.setProps({ abierto: false })
    expect(document.body.style.overflow).toBe('')
  })

  it('valida que el nombre sea obligatorio', async () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: true,
        deviceId: 'dev-001',
      },
    })

    const form = wrapper.find('form')
    await form.trigger('submit.prevent')

    expect(wrapper.text()).toContain('El nombre de la carga es obligatorio.')
    expect(wrapper.emitted('crear')).toBeUndefined()
  })

  it('valida que la potencia sea un número positivo si se ingresa', async () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: true,
        deviceId: 'dev-001',
      },
    })

    const inputNombre = wrapper.find('[data-test="input-nombre-carga"]')
    await inputNombre.setValue('Horno Eléctrico')

    const inputPotencia = wrapper.find('#potencia-carga')
    await inputPotencia.setValue('-50')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain('La potencia nominal debe ser un número positivo.')
    expect(wrapper.emitted('crear')).toBeUndefined()

    // Caso 0 o NaN
    await inputPotencia.setValue('0')
    await wrapper.find('form').trigger('submit.prevent')
    expect(wrapper.text()).toContain('La potencia nominal debe ser un número positivo.')
  })

  it('emite crear con payload correcto con potencia numérica', async () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: true,
        deviceId: 'dev-001',
      },
    })

    await wrapper.find('[data-test="input-nombre-carga"]').setValue('Aire Acondicionado')
    await wrapper.find('#categoria-carga').setValue('CLIMATIZACION')
    await wrapper.find('#naturaleza-carga').setValue('MOTOR')
    await wrapper.find('#potencia-carga').setValue('2500')

    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('crear')?.[0]).toEqual([
      {
        dispositivo_id: 'dev-001',
        nombre: 'Aire Acondicionado',
        categoria: 'CLIMATIZACION',
        naturaleza_electrica: 'MOTOR',
        potencia_nominal_w: 2500,
      },
    ])
  })

  it('emite crear con potencia_nominal_w null cuando no se especifica potencia', async () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: true,
        deviceId: 'dev-001',
      },
    })

    await wrapper.find('[data-test="input-nombre-carga"]').setValue('Lámpara LED')
    await wrapper.find('#categoria-carga').setValue('ILUMINACION')
    await wrapper.find('#naturaleza-carga').setValue('ELECTRONICA')

    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('crear')?.[0]).toEqual([
      {
        dispositivo_id: 'dev-001',
        nombre: 'Lámpara LED',
        categoria: 'ILUMINACION',
        naturaleza_electrica: 'ELECTRONICA',
        potencia_nominal_w: null,
      },
    ])
  })

  it('emite cerrar al hacer click en el backdrop, el botón ✕ y el botón Cancelar', async () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: true,
        deviceId: 'dev-001',
      },
    })

    // Click backdrop
    const backdrop = wrapper.find('.backdrop-blur-sm')
    await backdrop.trigger('click')
    expect(wrapper.emitted('cerrar')?.length).toBe(1)

    // Click botón ✕
    const btnCerrar = wrapper.find('button[aria-label="Cerrar modal"]')
    await btnCerrar.trigger('click')
    expect(wrapper.emitted('cerrar')?.length).toBe(2)

    // Click botón Cancelar
    const btnCancelar = wrapper.findAll('button').find((b) => b.text() === 'Cancelar')
    expect(btnCancelar).toBeDefined()
    await btnCancelar?.trigger('click')
    expect(wrapper.emitted('cerrar')?.length).toBe(3)
  })

  it('maneja evento Escape para cerrar el modal solo si está abierto', () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: true,
        deviceId: 'dev-001',
      },
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('cerrar')?.length).toBe(1)

    // Otras teclas no emiten cerrar
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(wrapper.emitted('cerrar')?.length).toBe(1)
  })

  it('no emite cerrar ante Escape si abierto es false', async () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: false,
        deviceId: 'dev-001',
      },
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('cerrar')).toBeUndefined()
  })

  it('limpia los listeners y restaura el overflow al desmontar', async () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: false,
        deviceId: 'dev-001',
      },
    })

    await wrapper.setProps({ abierto: true })
    expect(document.body.style.overflow).toBe('hidden')

    wrapper.unmount()
    expect(document.body.style.overflow).toBe('')

    // Despachar Escape después de desmontar no debe lanzar ni emitir
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  })

  it('muestra estado guardando en el botón de submit', () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: true,
        deviceId: 'dev-001',
        guardando: true,
      },
    })

    const btnSubmit = wrapper.find('button[type="submit"]')
    expect(btnSubmit.text()).toBe('Guardando...')
    expect(btnSubmit.attributes('disabled')).toBeDefined()
  })

  it('resetea el formulario al abrir de nuevo', async () => {
    const wrapper = mount(ModalCrearCarga, {
      props: {
        abierto: true,
        deviceId: 'dev-001',
      },
    })

    await wrapper.find('[data-test="input-nombre-carga"]').setValue('Texto temporal')
    await wrapper.setProps({ abierto: false })
    await wrapper.setProps({ abierto: true })

    const inputNombre = wrapper.find<HTMLInputElement>('[data-test="input-nombre-carga"]')
    expect(inputNombre.element.value).toBe('')
  })
})
