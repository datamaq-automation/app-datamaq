import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import CopilotChat from '@/features/copilot/components/CopilotChat.vue'
import { useCopilotStore } from '@/features/copilot/stores/copilotStore'

describe('features/copilot/components/CopilotChat.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renderiza el botón flotante para abrir el chat cuando el panel está cerrado', () => {
    const wrapper = mount(CopilotChat)
    expect(wrapper.find('[data-test="btn-abrir-copilot"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="copilot-chat-panel"]').exists()).toBe(false)
  })

  it('abre el panel del chat al hacer clic en el botón flotante', async () => {
    const wrapper = mount(CopilotChat)
    await wrapper.find('[data-test="btn-abrir-copilot"]').trigger('click')

    expect(wrapper.find('[data-test="copilot-chat-panel"]').exists()).toBe(true)
  })

  it('se oculta por completo cuando el modo Kiosk está activo', () => {
    const copilotStore = useCopilotStore()
    copilotStore.abrirChat()

    const wrapper = mount(CopilotChat, {
      props: { modoKiosk: true },
    })
    expect(wrapper.find('[data-test="btn-abrir-copilot"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="copilot-chat-panel"]').exists()).toBe(false)
  })
})
