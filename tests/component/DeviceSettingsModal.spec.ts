import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import DeviceSettingsModal from '@/features/telemetria/components/DeviceSettingsModal.vue'
import { dispositivoValido } from '../fixtures'

describe('features/telemetria/components/DeviceSettingsModal', () => {
  it('no se renderiza cuando abierto es false', () => {
    const wrapper = mount(DeviceSettingsModal, {
      props: { abierto: false, dispositivo: null },
    })
    expect(wrapper.find('[data-test="modal-configuracion-dispositivo"]').exists()).toBe(false)
  })

  it('se renderiza con los datos del dispositivo cargados', () => {
    const wrapper = mount(DeviceSettingsModal, {
      props: { abierto: true, dispositivo: dispositivoValido },
    })
    expect(wrapper.find('[data-test="modal-configuracion-dispositivo"]').exists()).toBe(true)
    const inputNombre = wrapper.find<HTMLInputElement>('[data-test="input-nombre-medidor"]')
    expect(inputNombre.element.value).toBe(dispositivoValido.nombre)
  })

  it('emite cerrar al hacer clic en el botón de cerrar o en el backdrop', async () => {
    const wrapper = mount(DeviceSettingsModal, {
      props: { abierto: true, dispositivo: dispositivoValido },
    })
    await wrapper.find('[data-test="btn-cerrar-configuracion"]').trigger('click')
    expect(wrapper.emitted('cerrar')).toBeTruthy()

    await wrapper.find('[data-test="modal-backdrop"]').trigger('click')
    expect(wrapper.emitted('cerrar')?.length).toBe(2)
  })

  it('muestra error de validación si el nombre está vacío', async () => {
    const wrapper = mount(DeviceSettingsModal, {
      props: { abierto: true, dispositivo: dispositivoValido },
    })
    await wrapper.find('[data-test="input-nombre-medidor"]').setValue('')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.text()).toContain('El nombre del medidor es obligatorio')
    expect(wrapper.emitted('guardar')).toBeUndefined()
  })

  it('emite guardar con los datos editados cuando el formulario es válido', async () => {
    const wrapper = mount(DeviceSettingsModal, {
      props: { abierto: true, dispositivo: dispositivoValido },
    })
    await wrapper.find('[data-test="input-nombre-medidor"]').setValue('Medidor TGBT Actualizado')
    await wrapper.find('[data-test="input-ubicacion-tag"]').setValue('Nave 3 · Columna 4')
    await wrapper.find('[data-test="select-tipo-instalacion"]').setValue('3P3W')
    await wrapper.find('[data-test="select-fases-con-ti"]').setValue('S,T')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('guardar')?.[0]).toEqual([
      {
        nombre: 'Medidor TGBT Actualizado',
        ubicacion_tag: 'Nave 3 · Columna 4',
        numero_serie: dispositivoValido.numero_serie,
        tipo_instalacion: '3P3W',
        fases_con_ti: 'S,T',
        categoria_tarifaria: 'T3',
        invertido: false,
        orden_fases: null,
      },
    ])
  })
})
