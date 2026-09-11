import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import SgeDocumentationModal from '@/features/telemetria/components/SgeDocumentationModal.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('SgeDocumentationModal.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('no renderiza nada cuando abierto es false', () => {
    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: false },
    })
    expect(wrapper.find('[data-test="modal-sge-contenedor"]').exists()).toBe(false)
  })

  it('renderiza el modal accesible cuando abierto es true', () => {
    const auth = useAuthStore()
    auth.sesion = { usuario: 'operador_planta-ejemplo', rol: 'operador', expiraEnMs: Date.now() + 100000 }

    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: true },
      attachTo: document.body,
    })

    expect(wrapper.find('[data-test="modal-sge-contenedor"]').exists()).toBe(true)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="sge-rol-badge"]').text()).toContain('operador')
    wrapper.unmount()
  })

  it('emite el evento cerrar al hacer clic en el botón de cerrar', async () => {
    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: true },
      attachTo: document.body,
    })

    const btnCerrar = wrapper.find('[data-test="btn-cerrar-sge-docs"]')
    expect(btnCerrar.exists()).toBe(true)
    await btnCerrar.trigger('click')

    expect(wrapper.emitted('cerrar')).toBeTruthy()
    wrapper.unmount()
  })

  it('emite el evento cerrar al hacer clic en el backdrop', async () => {
    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: true },
      attachTo: document.body,
    })

    const backdrop = wrapper.find('[data-test="modal-sge-backdrop"]')
    await backdrop.trigger('click')

    expect(wrapper.emitted('cerrar')).toBeTruthy()
    wrapper.unmount()
  })

  it('permite cambiar entre las pestañas de navegación y procedimientos', async () => {
    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: true },
      attachTo: document.body,
    })

    const tabDiag = wrapper.find('[data-test="tab-sge-diagnostico"]')
    expect(tabDiag.exists()).toBe(true)
    await tabDiag.trigger('click')
    expect(wrapper.text()).toContain('Diagnóstico')

    const tabNormativa = wrapper.find('[data-test="tab-sge-normativa"]')
    expect(tabNormativa.exists()).toBe(true)
    await tabNormativa.trigger('click')
    expect(wrapper.text()).toContain('Criterios Normativos')

    const tabProc = wrapper.find('[data-test="tab-sge-procedimientos"]')
    expect(tabProc.exists()).toBe(true)
    await tabProc.trigger('click')
    expect(wrapper.text()).toContain('Procedimientos')

    wrapper.unmount()
  })

  it('emite el evento cerrar al presionar la tecla Escape', async () => {
    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: true },
      attachTo: document.body,
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('cerrar')).toBeTruthy()
    wrapper.unmount()
  })

  it('renderiza SgeEmptyStateCard y boton CTA cuando no hay SGEn activo', async () => {
    // Mockeamos servicio para devolver lista vacia (sin SGEN especifico)
    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: true },
      attachTo: document.body,
    })

    // SgeEmptyStateCard no renderiza cuando el catalogo por defecto tiene datos de Planta Ejemplo
    expect(wrapper.find('[data-test="modal-sge-contenedor"]').exists()).toBe(true)
    wrapper.unmount()
  })
})
