import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import UnifilarToolbar from '@/features/unifilar/components/UnifilarToolbar.vue'

describe('features/telemetria/components/unifilar/UnifilarToolbar', () => {
  it('renderiza botones de modo y emite cambios de modo', async () => {
    const wrapper = mount(UnifilarToolbar, {
      props: { modo: 'potencia' },
    })

    await wrapper.find('[data-test="btn-modo-calidad"]').trigger('click')
    expect(wrapper.emitted('update:modo')?.[0]).toEqual(['calidad'])

    await wrapper.find('[data-test="btn-modo-esquematico"]').trigger('click')
    expect(wrapper.emitted('update:modo')?.[1]).toEqual(['esquematico'])

    await wrapper.find('[data-test="btn-modo-potencia"]').trigger('click')
    expect(wrapper.emitted('update:modo')?.[2]).toEqual(['potencia'])
  })

  it('emite eventos de zoom y centrado', async () => {
    const wrapper = mount(UnifilarToolbar, {
      props: { modo: 'potencia' },
    })

    await wrapper.find('[data-test="btn-zoom-in"]').trigger('click')
    expect(wrapper.emitted('zoom-in')).toBeTruthy()

    await wrapper.find('[data-test="btn-zoom-out"]').trigger('click')
    expect(wrapper.emitted('zoom-out')).toBeTruthy()

    await wrapper.find('[data-test="btn-reset-view"]').trigger('click')
    expect(wrapper.emitted('reset-view')).toBeTruthy()
  })

  it('arranca con la leyenda IEC cerrada y la abre/cierra con el botón ⓘ', async () => {
    const wrapper = mount(UnifilarToolbar, {
      props: { modo: 'potencia' },
    })

    expect(wrapper.find('[data-test="popover-leyenda-iec"]').exists()).toBe(false)

    await wrapper.find('[data-test="btn-leyenda-iec"]').trigger('click')
    const popover = wrapper.find('[data-test="popover-leyenda-iec"]')
    expect(popover.exists()).toBe(true)
    expect(popover.text()).toContain('Cerrado (en servicio)')
    expect(popover.text()).toContain('Abierto (Seguro)')
    expect(popover.text()).toContain('Disparado por falla')

    await wrapper.find('[data-test="btn-leyenda-iec"]').trigger('click')
    expect(wrapper.find('[data-test="popover-leyenda-iec"]').exists()).toBe(false)
  })

  it('emite el modo layout y oculta zoom/leyenda cuando ese modo está activo', async () => {
    const wrapper = mount(UnifilarToolbar, {
      props: { modo: 'potencia' },
    })

    await wrapper.find('[data-test="btn-modo-layout"]').trigger('click')
    expect(wrapper.emitted('update:modo')?.[0]).toEqual(['layout'])

    await wrapper.setProps({ modo: 'layout' })
    expect(wrapper.find('[data-test="btn-leyenda-iec"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="btn-zoom-in"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="btn-zoom-out"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="btn-reset-view"]').exists()).toBe(false)
  })
})
