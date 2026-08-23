import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import NormativeCriteriaModal from '@/features/telemetria/components/NormativeCriteriaModal.vue'

describe('features/telemetria/components/NormativeCriteriaModal', () => {
  it('no renderiza contenido cuando abierto es false', () => {
    const wrapper = mount(NormativeCriteriaModal, {
      props: { abierto: false },
    })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('renderiza el modal accesible con las 4 secciones normativas cuando abierto es true', () => {
    const wrapper = mount(NormativeCriteriaModal, {
      props: { abierto: true },
    })

    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.find('#modal-criterios-titulo').text()).toContain('Criterios y Normativas')

    // 1. Factor de potencia ENRE
    expect(wrapper.text()).toContain('Factor de Potencia')
    expect(wrapper.text()).toContain('0.95')

    // 2. Tensión de suministro ENRE
    expect(wrapper.text()).toContain('Tensión de Suministro')
    expect(wrapper.text()).toContain('198')
    expect(wrapper.text()).toContain('242')

    // 3. Desbalance NEMA / IEC
    expect(wrapper.text()).toContain('Desbalance de Fases')
    expect(wrapper.text()).toContain('2.0%')

    // 4. Código de conductores IRAM
    expect(wrapper.text()).toContain('Código de Conductores')
    expect(wrapper.text()).toContain('IRAM 2183')

    // 5. Distorsión armónica IEEE 519
    expect(wrapper.text()).toContain('Distorsión Armónica')
    expect(wrapper.text()).toContain('IEEE 519')
    expect(wrapper.text()).toContain('5.0%')

    // Enlace a la web pública
    const link = wrapper.find('[data-test="link-web-normativas"]')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toContain('datamaq.com.ar')
  })

  it('emite cerrar al hacer clic en el botón de cerrar', async () => {
    const wrapper = mount(NormativeCriteriaModal, {
      props: { abierto: true },
    })

    const btnCerrar = wrapper.find('[data-test="btn-cerrar-modal"]')
    expect(btnCerrar.exists()).toBe(true)
    await btnCerrar.trigger('click')

    expect(wrapper.emitted('cerrar')).toBeTruthy()
  })

  it('emite cerrar al hacer clic en el backdrop', async () => {
    const wrapper = mount(NormativeCriteriaModal, {
      props: { abierto: true },
    })

    const backdrop = wrapper.find('[data-test="modal-backdrop"]')
    expect(backdrop.exists()).toBe(true)
    await backdrop.trigger('click')

    expect(wrapper.emitted('cerrar')).toBeTruthy()
  })

  it('emite cerrar al presionar la tecla Escape', async () => {
    const wrapper = mount(NormativeCriteriaModal, {
      props: { abierto: true },
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('cerrar')).toBeTruthy()

    // No emite cerrar con otras teclas
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(wrapper.emitted('cerrar')?.length).toBe(1)
  })

  it('controla el bloqueo de scroll en el body al abrir y cerrar', async () => {
    const wrapper = mount(NormativeCriteriaModal, {
      props: { abierto: false },
    })

    expect(document.body.style.overflow).toBe('')
    await wrapper.setProps({ abierto: true })
    expect(document.body.style.overflow).toBe('hidden')
    await wrapper.setProps({ abierto: false })
    expect(document.body.style.overflow).toBe('')

    wrapper.unmount()
    expect(document.body.style.overflow).toBe('')
  })
})
