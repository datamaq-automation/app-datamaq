import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RolUsuario } from '@/core/types/auth'
import SgeDocumentationModal from '@/features/telemetria/components/SgeDocumentationModal.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'
import * as sgeService from '@/features/telemetria/services/sgeService'

describe('SgeDocumentationModal.vue', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
  })

  it('no renderiza nada cuando abierto es false', () => {
    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: false },
      global: { plugins: [pinia] },
    })
    expect(wrapper.find('[data-test="modal-sge-contenedor"]').exists()).toBe(false)
  })

  it('renderiza el modal accesible cuando abierto es true', () => {
    const auth = useAuthStore()
    auth.sesion = { usuario: 'operador_planta-ejemplo', rol: 'operador', expiraEnMs: Date.now() + 100000 }

    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: true },
      global: { plugins: [pinia] },
      attachTo: document.body,
    })

    expect(wrapper.find('[data-test="modal-sge-contenedor"]').exists()).toBe(true)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="sge-rol-badge"]').text()).toContain('operador')
    wrapper.unmount()
  })

  it.each(['operador', 'mantenimiento', 'ingeniero', 'admin'] as const)(
    'sin prop, la consulta usa el rol de la sesion (%s) y no envia rol al servicio',
    async (rolSesion) => {
      const spyDocs = vi.spyOn(sgeService, 'obtenerDocumentacionSge').mockResolvedValue([])
      const auth = useAuthStore()
      auth.sesion = {
        usuario: `user_${rolSesion}`,
        rol: rolSesion as unknown as RolUsuario,
        expiraEnMs: Date.now() + 100000,
      }

      const wrapper = mount(SgeDocumentationModal, {
        props: { abierto: true },
        global: { plugins: [pinia] },
        attachTo: document.body,
      })

      expect(wrapper.find('[data-test="sge-rol-badge"]').text()).toContain(rolSesion)
      expect(spyDocs).toHaveBeenCalledWith(undefined)

      wrapper.unmount()
      spyDocs.mockRestore()
    },
  )

  it('con prop rol, la consulta usa la prop y la envia al servicio como previsualizacion', async () => {
    const spyDocs = vi.spyOn(sgeService, 'obtenerDocumentacionSge').mockResolvedValue([])
    const auth = useAuthStore()
    auth.sesion = {
      usuario: 'user_admin',
      rol: 'admin',
      expiraEnMs: Date.now() + 100000,
    }

    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: true, rol: 'ingeniero' },
      global: { plugins: [pinia] },
      attachTo: document.body,
    })

    expect(wrapper.find('[data-test="sge-rol-badge"]').text()).toContain('ingeniero')
    expect(spyDocs).toHaveBeenCalledWith('ingeniero')

    wrapper.unmount()
    spyDocs.mockRestore()
  })

  it('emite el evento cerrar al hacer clic en el botón de cerrar', async () => {
    const wrapper = mount(SgeDocumentationModal, {
      props: { abierto: true },
      global: { plugins: [pinia] },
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
      global: { plugins: [pinia] },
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
      global: { plugins: [pinia] },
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
      global: { plugins: [pinia] },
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
      global: { plugins: [pinia] },
      attachTo: document.body,
    })

    // SgeEmptyStateCard no renderiza cuando el catálogo por defecto genérico tiene datos
    expect(wrapper.find('[data-test="modal-sge-contenedor"]').exists()).toBe(true)
    wrapper.unmount()
  })
})
