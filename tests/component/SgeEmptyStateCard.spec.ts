import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import SgeEmptyStateCard from '@/features/telemetria/components/SgeEmptyStateCard.vue'

describe('SgeEmptyStateCard.vue', () => {
  it('renderiza correctamente el mensaje y la insignia de telemetría estándar', () => {
    const wrapper = mount(SgeEmptyStateCard, {
      props: {
        mensaje: 'Planta de prueba sin caracterización energética',
      },
    })

    expect(wrapper.find('[data-test="sge-empty-state"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Telemetría Estándar · SGEn no configurado')
    expect(wrapper.text()).toContain('Planta de prueba sin caracterización energética')
  })

  it('permite accionar el botón de solicitud de asesoramiento', async () => {
    const spyOpen = vi.spyOn(window, 'open').mockImplementation(() => null)

    const wrapper = mount(SgeEmptyStateCard)
    const btn = wrapper.find('[data-test="btn-solicitar-sgen"]')
    expect(btn.exists()).toBe(true)
    await btn.trigger('click')

    expect(spyOpen).toHaveBeenCalledOnce()
    const llamada = spyOpen.mock.calls[0]
    expect(llamada?.[0]).toContain('mailto:contacto@datamaq.com.ar')
    spyOpen.mockRestore()
  })
})
