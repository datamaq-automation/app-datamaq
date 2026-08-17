import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import BaseButton from '@/shared/ui/BaseButton.vue'

describe('shared/ui/BaseButton', () => {
  it('renderiza slot y tipo por defecto', () => {
    const wrapper = mount(BaseButton, { slots: { default: 'Enviar' } })
    expect(wrapper.text()).toContain('Enviar')
    expect(wrapper.attributes('type')).toBe('button')
    expect(wrapper.attributes('disabled')).toBeUndefined()
  })

  it('respeta tipo y deshabilitado', () => {
    const wrapper = mount(BaseButton, {
      props: { tipo: 'submit', deshabilitado: true },
      slots: { default: 'Guardar' },
    })
    expect(wrapper.attributes('type')).toBe('submit')
    expect(wrapper.attributes('disabled')).toBeDefined()
  })

  it('aplica variante peligro', () => {
    const wrapper = mount(BaseButton, { props: { variante: 'peligro' } })
    expect(wrapper.classes()).toContain('bg-dm-danger')
  })
})
