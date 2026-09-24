import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import FormularioSubidaFactura from '@/features/facturas/components/FormularioSubidaFactura.vue'

describe('features/facturas/components/FormularioSubidaFactura.vue', () => {
  it('muestra el aviso de flujo GitOps', () => {
    const wrapper = mount(FormularioSubidaFactura)
    expect(wrapper.find('[data-test="factura-aviso-gitops"]').exists()).toBe(true)
  })

  it('deshabilita los campos y el botón', () => {
    const wrapper = mount(FormularioSubidaFactura)

    expect(wrapper.find('[data-test="factura-periodo"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-test="factura-archivo"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-test="factura-subir"]').attributes('disabled')).toBeDefined()
  })
})
