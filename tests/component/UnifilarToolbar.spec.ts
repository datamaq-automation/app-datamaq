import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import UnifilarToolbar from '@/features/telemetria/components/unifilar/UnifilarToolbar.vue'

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
})
