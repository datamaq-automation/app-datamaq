import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { CLAVES_BLOQUE_CANVAS } from '@/core/schemas/modeloNegocio'
import {
  crearServicioModeloNegocioMock,
  type ServicioModeloNegocio,
} from '@/core/services/modeloNegocio'
import ModeloNegocioView from '@/features/modelo-negocio/views/ModeloNegocioView.vue'

const montar = (servicio: ServicioModeloNegocio = crearServicioModeloNegocioMock()) =>
  mount(ModeloNegocioView, { props: { servicio } })

describe('features/modelo-negocio/views/ModeloNegocioView', () => {
  it('muestra los 9 bloques del canvas, cada uno con estado vacío explícito', async () => {
    const wrapper = montar()
    await flushPromises()

    for (const clave of CLAVES_BLOQUE_CANVAS) {
      expect(wrapper.find(`[data-test="bloque-${clave}"]`).exists()).toBe(true)
      expect(wrapper.find(`[data-test="vacio-${clave}"]`).text()).toContain('Sin contenido')
    }
    expect(wrapper.findAll('section')).toHaveLength(9)
  })

  it('agrega un ítem a un bloque y reemplaza el estado vacío', async () => {
    const wrapper = montar()
    await flushPromises()

    const bloque = wrapper.find('[data-test="bloque-canales"]')
    await bloque.find('input').setValue('Venta directa')
    await bloque.find('form').trigger('submit')
    await flushPromises()

    expect(bloque.text()).toContain('Venta directa')
    expect(wrapper.find('[data-test="vacio-canales"]').exists()).toBe(false)
  })

  it('edita el texto de un ítem', async () => {
    const wrapper = montar()
    await flushPromises()

    const bloque = wrapper.find('[data-test="bloque-propuesta_valor"]')
    await bloque.find('input').setValue('Ahorro energético')
    await bloque.find('form').trigger('submit')
    await flushPromises()

    await bloque.find('button[aria-label="Editar: Ahorro energético"]').trigger('click')
    await bloque.find('input[type="text"]').setValue('Ahorro y trazabilidad')
    await bloque.find('form.flex-col').trigger('submit')
    await flushPromises()

    expect(bloque.text()).toContain('Ahorro y trazabilidad')
    expect(bloque.text()).not.toContain('Ahorro energético')
  })

  it('elimina un ítem y vuelve el estado vacío', async () => {
    const wrapper = montar()
    await flushPromises()

    const bloque = wrapper.find('[data-test="bloque-socios_clave"]')
    await bloque.find('input').setValue('Proveedor de sensores')
    await bloque.find('form').trigger('submit')
    await flushPromises()

    await bloque.find('button[aria-label="Eliminar: Proveedor de sensores"]').trigger('click')
    await flushPromises()

    expect(bloque.text()).not.toContain('Proveedor de sensores')
    expect(wrapper.find('[data-test="vacio-socios_clave"]').exists()).toBe(true)
  })

  it('no agrega un ítem con texto sólo de espacios', async () => {
    const wrapper = montar()
    await flushPromises()

    const bloque = wrapper.find('[data-test="bloque-canales"]')
    await bloque.find('input').setValue('   ')
    await bloque.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[data-test="vacio-canales"]').exists()).toBe(true)
  })

  it('muestra un error accesible en el bloque cuando el servicio rechaza la operación', async () => {
    const servicioQueFalla: ServicioModeloNegocio = {
      ...crearServicioModeloNegocioMock(),
      agregarItem: async () => {
        throw new Error('rechazado')
      },
    }
    const wrapper = montar(servicioQueFalla)
    await flushPromises()

    const bloque = wrapper.find('[data-test="bloque-recursos_clave"]')
    await bloque.find('input').setValue('Algo')
    await bloque.find('form').trigger('submit')
    await flushPromises()

    const alerta = bloque.find('[role="alert"]')
    expect(alerta.exists()).toBe(true)
    expect(alerta.text()).toContain('entre 1 y 500 caracteres')
  })

  it('muestra un mensaje de error si no se puede cargar el modelo', async () => {
    const servicioCaido: ServicioModeloNegocio = {
      ...crearServicioModeloNegocioMock(),
      obtenerModelo: async () => {
        throw new Error('sin red')
      },
    }
    const wrapper = montar(servicioCaido)
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('No se pudo cargar')
    expect(wrapper.find('[data-test="bloque-canales"]').exists()).toBe(false)
  })

  it('no aplica gating por plan: la pantalla es visible sin condiciones', async () => {
    const wrapper = montar()
    await flushPromises()
    expect(wrapper.find('h1').text()).toBe('Modelo de negocio')
  })
})
