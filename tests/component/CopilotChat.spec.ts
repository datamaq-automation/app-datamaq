import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import CopilotChat from '@/features/copilot/components/CopilotChat.vue'
import { useCopilotStore } from '@/features/copilot/stores/copilotStore'

const { backMock } = vi.hoisted(() => ({
  backMock: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    back: backMock,
  }),
}))

describe('features/copilot/components/CopilotChat.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    backMock.mockReset()
  })

  it('monta el panel de chat abierto y visible por defecto sin botón flotante FAB (T1)', () => {
    const wrapper = mount(CopilotChat)
    expect(wrapper.find('[data-test="btn-abrir-copilot"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="copilot-chat-panel"]').exists()).toBe(true)
  })

  it('renderiza la cabecera del chat con título y botón de volver (T2)', () => {
    const wrapper = mount(CopilotChat)
    expect(wrapper.find('[data-test="btn-volver-chat"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Co-Pilot')
  })

  it('ejecuta router.back() al hacer clic en el botón volver (T3)', async () => {
    const wrapper = mount(CopilotChat)
    await wrapper.find('[data-test="btn-volver-chat"]').trigger('click')
    expect(backMock).toHaveBeenCalledTimes(1)
  })

  it('el campo de entrada es un textarea multilínea (T4)', () => {
    const wrapper = mount(CopilotChat)
    const textarea = wrapper.find('textarea[data-test="input-copilot-consulta"]')
    expect(textarea.exists()).toBe(true)
  })

  it('envía el mensaje al presionar Enter sin Shift y limpia el texto (T5)', async () => {
    const wrapper = mount(CopilotChat)
    const store = useCopilotStore()
    const enviarSpy = vi.spyOn(store, 'enviarConsulta').mockResolvedValue(undefined)

    const textarea = wrapper.get('textarea[data-test="input-copilot-consulta"]')
    await textarea.setValue('Revisar factor de potencia')
    await textarea.trigger('keydown', { key: 'Enter', shiftKey: false })

    expect(enviarSpy).toHaveBeenCalledWith('Revisar factor de potencia')
    expect((textarea.element as HTMLTextAreaElement).value).toBe('')
  })

  it('no envía el mensaje al presionar Shift + Enter (permite nueva línea) (T6)', async () => {
    const wrapper = mount(CopilotChat)
    const store = useCopilotStore()
    const enviarSpy = vi.spyOn(store, 'enviarConsulta').mockResolvedValue(undefined)

    const textarea = wrapper.get('textarea[data-test="input-copilot-consulta"]')
    await textarea.setValue('Línea 1')
    await textarea.trigger('keydown', { key: 'Enter', shiftKey: true })

    expect(enviarSpy).not.toHaveBeenCalled()
  })

  it('envía el mensaje al pulsar el botón de envío táctil (T7)', async () => {
    const wrapper = mount(CopilotChat)
    const store = useCopilotStore()
    const enviarSpy = vi.spyOn(store, 'enviarConsulta').mockResolvedValue(undefined)

    const textarea = wrapper.get('textarea[data-test="input-copilot-consulta"]')
    await textarea.setValue('Consulta táctil')
    await wrapper.get('[data-test="btn-enviar-copilot"]').trigger('click')

    expect(enviarSpy).toHaveBeenCalledWith('Consulta táctil')
  })

  it('el botón de envío está deshabilitado si el texto está en blanco (T8)', async () => {
    const wrapper = mount(CopilotChat)
    const btn = wrapper.get('[data-test="btn-enviar-copilot"]')
    expect(btn.attributes('disabled')).toBeDefined()

    const textarea = wrapper.get('textarea[data-test="input-copilot-consulta"]')
    await textarea.setValue('  ')
    expect(btn.attributes('disabled')).toBeDefined()

    await textarea.setValue('Texto válido')
    expect(btn.attributes('disabled')).toBeUndefined()
  })

  it('se oculta por completo cuando modoKiosk es true (T9)', () => {
    const wrapper = mount(CopilotChat, {
      props: { modoKiosk: true },
    })
    expect(wrapper.find('[data-test="copilot-chat-panel"]').exists()).toBe(false)
  })
})
