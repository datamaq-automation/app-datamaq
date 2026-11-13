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

  it('renderiza el banner discreto superior de asistencia en desarrollo (T10, D4)', () => {
    const wrapper = mount(CopilotChat)
    const banner = wrapper.find('[data-test="banner-asistente-desarrollo"]')
    expect(banner.exists()).toBe(true)
    expect(banner.text()).toContain('Asistente en desarrollo')
    expect(banner.text()).toContain('Diagnóstico acotado a tu planta')
  })

  it('renderiza el switch de consentimiento para Groq vinculado a permiteIaRemota (T11, D4.5)', async () => {
    const wrapper = mount(CopilotChat)
    const store = useCopilotStore()
    const switchGroq = wrapper.find<HTMLInputElement>(
      'input[data-test="switch-consentimiento-groq"]',
    )

    expect(switchGroq.exists()).toBe(true)
    expect(store.permiteIaRemota).toBe(false)
    expect(switchGroq.element.checked).toBe(false)

    await switchGroq.setValue(true)
    expect(store.permiteIaRemota).toBe(true)
  })

  it('muestra aviso sugerido si la respuesta previa requirio consentimiento (T12)', () => {
    const store = useCopilotStore()
    store.ultimoConsentimientoRequerido = true

    const wrapper = mount(CopilotChat)
    const aviso = wrapper.find('[data-test="aviso-consentimiento-requerido"]')
    expect(aviso.exists()).toBe(true)
    expect(aviso.text()).toContain('análisis avanzado')
  })

  it('renderiza el botón de conectar Claude.ai y abre el modal MCP al hacer clic (T13, Issue #188 / #192)', async () => {
    const wrapper = mount(CopilotChat)
    const btnMcp = wrapper.find('[data-test="btn-conectar-mcp"]')
    expect(btnMcp.exists()).toBe(true)
    expect(btnMcp.text()).toContain('Conectar con Claude.ai')
    expect(wrapper.find('[data-test="badge-web-1clic"]').text()).toContain('Web 1-Clic')

    expect(wrapper.find('[data-test="modal-conectar-mcp"]').exists()).toBe(false)
    await btnMcp.trigger('click')
    expect(wrapper.find('[data-test="modal-conectar-mcp"]').exists()).toBe(true)
  })
})
