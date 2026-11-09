import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import FormularioCargaFactura from '@/features/facturas/components/FormularioCargaFactura.vue'

describe('features/facturas/components/FormularioCargaFactura.vue', () => {
  it('renderiza todos los campos de conceptos y el total facturado', () => {
    const wrapper = mount(FormularioCargaFactura)

    expect(wrapper.find('[data-test="input-periodo"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="input-total-facturado"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="input-cargos-potencia"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="input-cargos-energia"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="input-recargo-exceso"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="input-penalizacion-reactiva"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="input-otros-impuestos"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="btn-guardar-factura"]').exists()).toBe(true)
  })

  it('muestra alerta roja y bloquea el boton guardar si la discrepancia supera $1,00 ARS', async () => {
    const wrapper = mount(FormularioCargaFactura)

    await wrapper.find('[data-test="input-total-facturado"]').setValue(1000)
    await wrapper.find('[data-test="input-cargos-potencia"]').setValue(300)
    await wrapper.find('[data-test="input-cargos-energia"]').setValue(500)
    // Suma conceptos: 800 vs Total: 1000 -> Discrepancia: 200

    const alerta = wrapper.find('[data-test="alerta-discrepancia"]')
    expect(alerta.exists()).toBe(true)
    expect(alerta.text()).toContain('200')
    expect(wrapper.find('[data-test="badge-balance-cuadrado"]').exists()).toBe(false)

    const btnGuardar = wrapper.find<HTMLButtonElement>('[data-test="btn-guardar-factura"]')
    expect(btnGuardar.element.disabled).toBe(true)
  })

  it('muestra badge verde "Balance Cuadrado" y habilita el guardado si la diferencia es <= $1,00 ARS', async () => {
    const wrapper = mount(FormularioCargaFactura)

    await wrapper.find('[data-test="input-periodo"]').setValue('2026-09')
    await wrapper.find('[data-test="input-total-facturado"]').setValue(1000.5)
    await wrapper.find('[data-test="input-cargos-potencia"]').setValue(300)
    await wrapper.find('[data-test="input-cargos-energia"]').setValue(500)
    await wrapper.find('[data-test="input-recargo-exceso"]').setValue(50)
    await wrapper.find('[data-test="input-penalizacion-reactiva"]').setValue(50)
    await wrapper.find('[data-test="input-otros-impuestos"]').setValue(100)
    // Suma: 1000 vs Total: 1000.5 -> Diferencia 0.5 <= 1.00

    expect(wrapper.find('[data-test="alerta-discrepancia"]').exists()).toBe(false)
    const badge = wrapper.find('[data-test="badge-balance-cuadrado"]')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toContain('Balance Cuadrado')

    const btnGuardar = wrapper.find<HTMLButtonElement>('[data-test="btn-guardar-factura"]')
    expect(btnGuardar.element.disabled).toBe(false)
  })

  it('emite evento guardar al hacer click en el boton habilitado', async () => {
    const wrapper = mount(FormularioCargaFactura)

    await wrapper.find('[data-test="input-periodo"]').setValue('2026-09')
    await wrapper.find('[data-test="input-total-facturado"]').setValue(1000)
    await wrapper.find('[data-test="input-cargos-potencia"]').setValue(1000)

    const btnGuardar = wrapper.find('[data-test="btn-guardar-factura"]')
    await btnGuardar.trigger('click')

    expect(wrapper.emitted('guardar')).toBeTruthy()
    expect(wrapper.emitted('guardar')?.[0]?.[0]).toMatchObject({
      periodo: '2026-09',
      totalFacturado: 1000,
      cargosPotencia: 1000,
    })
  })
})
