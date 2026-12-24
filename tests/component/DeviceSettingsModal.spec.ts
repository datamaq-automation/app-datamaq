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
    expect(wrapper.emitted('guardar')?.[0]).toEqual([{ nombre: 'Otro nombre' }])
  })

  it('manda solo lo que cambió, sin la inversión ni el orden de fases', async () => {
    const wrapper = mount(DeviceSettingsModal, {
      props: {
        abierto: true,
        dispositivo: { ...dispositivoValido, ubicacion_tag: 'Nave 2' },
        puedeCalibrar: true,
      },
    })
    await wrapper.find('[data-test="input-nombre-medidor"]').setValue('Medidor TGBT Actualizado')
    await wrapper.find('[data-test="input-ubicacion-tag"]').setValue('')
    await wrapper.find('[data-test="select-tipo-instalacion"]').setValue('GENERACION_FV')
    await wrapper.find('[data-test="select-fases-con-ti"]').setValue('S,T')
    await wrapper.find('#checkbox-invertido').setValue(true)
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('guardar')?.[0]).toEqual([
      {
        nombre: 'Medidor TGBT Actualizado',
        // Vacío y no `null`: el backend ignora los `null`, y quedaría la ubicación anterior.
        ubicacion_tag: '',
        tipo_instalacion: 'GENERACION_FV',
        fases_con_ti: 'S,T',
      },
    ])
  })

  it('sin cambios, lo dice y no llama al servidor', async () => {
    const wrapper = mount(DeviceSettingsModal, {
      props: { abierto: true, dispositivo: dispositivoValido, puedeCalibrar: true },
    })
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('guardar')).toBeUndefined()
    expect(wrapper.get('[role="alert"]').text()).toBe('No hay cambios para guardar.')
  })

  it('el uso es Consumo o Generación solar; otro valor se muestra tal cual y no se cambia', async () => {
    const montarCon = (tipo_instalacion: string | null) =>
      mount(DeviceSettingsModal, {
        props: {
          abierto: true,
          dispositivo: { ...dispositivoValido, tipo_instalacion },
          puedeCalibrar: true,
        },
      })
    const opciones = (w: ReturnType<typeof montarCon>) =>
      w.findAll('[data-test="select-tipo-instalacion"] option').map((o) => o.text())
    expect(opciones(montarCon('CONSUMO'))).toEqual(['Consumo', 'Generación solar'])
    expect(opciones(montarCon(null))).toEqual(['Sin dato', 'Consumo', 'Generación solar'])

    const otro = montarCon('3P4W')
    expect(opciones(otro)).toEqual(['3P4W', 'Consumo', 'Generación solar'])
    const select = otro.get<HTMLSelectElement>('[data-test="select-tipo-instalacion"]')
    expect(select.element.value).toBe('3P4W')
    await otro.find('[data-test="input-nombre-medidor"]').setValue('Otro nombre')
    await otro.find('form').trigger('submit')
    expect(otro.emitted('guardar')?.[0]).toEqual([{ nombre: 'Otro nombre' }])
  })

  describe('categoría tarifaria (texto libre con sugerencias)', () => {
    it('muestra la tarifa actual aunque no esté en las sugerencias (T3-MT) y guardar otra cosa no la manda', async () => {
      const wrapper = mount(DeviceSettingsModal, {
        props: {
          abierto: true,
          dispositivo: { ...dispositivoValido, categoria_tarifaria: 'T3-MT' },
        },
      })
      const input = wrapper.find<HTMLInputElement>('[data-test="input-categoria-tarifaria"]')
      expect(input.element.value).toBe('T3-MT')

      await wrapper.find('[data-test="input-nombre-medidor"]').setValue('Otro nombre')
      await wrapper.find('form').trigger('submit')

      expect(wrapper.emitted('guardar')?.[0]).toEqual([{ nombre: 'Otro nombre' }])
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

    it('no deja borrar la tarifa: el servidor la reemplazaría por otra', async () => {
      const wrapper = mount(DeviceSettingsModal, {
        props: { abierto: true, dispositivo: { ...dispositivoValido, categoria_tarifaria: 'T2' } },
      })
      await wrapper.find('[data-test="input-categoria-tarifaria"]').setValue('   ')
      await wrapper.find('form').trigger('submit')

      expect(wrapper.emitted('guardar')).toBeUndefined()
      expect(wrapper.get('[role="alert"]').text()).toContain('no se puede borrar')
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
