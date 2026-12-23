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

  it('sin permiso para calibrar, la muestra en solo lectura y no la manda al guardar', async () => {
    const wrapper = mount(DeviceSettingsModal, {
      props: {
        abierto: true,
        dispositivo: { ...dispositivoValido, tipo_instalacion: '3P3W', fases_con_ti: 'S,T' },
      },
    })
    expect(wrapper.findAll('select, input[type="checkbox"]')).toHaveLength(0)
    const lectura = wrapper.get('[data-test="calibracion-solo-lectura"]').text()
    expect(lectura).toContain('3P3W')
    expect(lectura).toContain('S,T')

    await wrapper.find('[data-test="input-nombre-medidor"]').setValue('Otro nombre')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('guardar')?.[0]).toEqual([
      {
        nombre: 'Otro nombre',
        ubicacion_tag: dispositivoValido.ubicacion_tag,
        numero_serie: dispositivoValido.numero_serie,
        categoria_tarifaria: null,
      },
    ])
  })

  it('emite guardar con los datos editados, calibración incluida, si puede calibrar', async () => {
    const wrapper = mount(DeviceSettingsModal, {
      props: { abierto: true, dispositivo: dispositivoValido, puedeCalibrar: true },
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
        categoria_tarifaria: null,
        invertido: false,
        orden_fases: null,
      },
    ])
  })

  describe('categoría tarifaria (texto libre con sugerencias)', () => {
    it('muestra la tarifa actual aunque no esté en las sugerencias (T3-MT) y guardar no la altera', async () => {
      const wrapper = mount(DeviceSettingsModal, {
        props: {
          abierto: true,
          dispositivo: { ...dispositivoValido, categoria_tarifaria: 'T3-MT' },
        },
      })
      const input = wrapper.find<HTMLInputElement>('[data-test="input-categoria-tarifaria"]')
      expect(input.element.value).toBe('T3-MT')

      await wrapper.find('form').trigger('submit')

      expect(wrapper.emitted('guardar')?.[0]?.[0]).toMatchObject({ categoria_tarifaria: 'T3-MT' })
    })

    it('si el dispositivo no tiene tarifa, el campo queda vacío (no inventa T3)', () => {
      const wrapper = mount(DeviceSettingsModal, {
        props: {
          abierto: true,
          dispositivo: { ...dispositivoValido, categoria_tarifaria: null },
        },
      })
      const input = wrapper.find<HTMLInputElement>('[data-test="input-categoria-tarifaria"]')
      expect(input.element.value).toBe('')
    })

    it('guardar sin tarifa y sin tocar el campo envía null', async () => {
      const wrapper = mount(DeviceSettingsModal, {
        props: {
          abierto: true,
          dispositivo: { ...dispositivoValido, categoria_tarifaria: null },
        },
      })

      await wrapper.find('form').trigger('submit')

      expect(wrapper.emitted('guardar')?.[0]?.[0]).toMatchObject({ categoria_tarifaria: null })
    })

    it('un campo vacío envía null (no escribe nada en el backend)', async () => {
      const wrapper = mount(DeviceSettingsModal, {
        props: { abierto: true, dispositivo: dispositivoValido },
      })
      await wrapper.find('[data-test="input-categoria-tarifaria"]').setValue('   ')

      await wrapper.find('form').trigger('submit')

      expect(wrapper.emitted('guardar')?.[0]?.[0]).toMatchObject({ categoria_tarifaria: null })
    })

    it('recorta espacios al guardar una tarifa escrita a mano', async () => {
      const wrapper = mount(DeviceSettingsModal, {
        props: { abierto: true, dispositivo: dispositivoValido },
      })
      await wrapper.find('[data-test="input-categoria-tarifaria"]').setValue('  T5M12  ')

      await wrapper.find('form').trigger('submit')

      expect(wrapper.emitted('guardar')?.[0]?.[0]).toMatchObject({ categoria_tarifaria: 'T5M12' })
    })

    it('ofrece las sugerencias conocidas en la lista del campo', () => {
      const wrapper = mount(DeviceSettingsModal, {
        props: { abierto: true, dispositivo: dispositivoValido },
      })
      const valores = wrapper
        .findAll('#sugerencias-categoria-tarifaria option')
        .map((o) => o.attributes('value'))
      expect(valores).toEqual(['T3', 'T3-MT', 'T2', 'T1-G', 'T1-R'])
      expect(wrapper.find('[data-test="input-categoria-tarifaria"]').attributes('list')).toBe(
        'sugerencias-categoria-tarifaria',
      )
    })
  })
})
