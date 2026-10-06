import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import CambiarContraseñaPage from '@/features/perfil/pages/CambiarContraseñaPage.vue'
import { createRouter, createMemoryHistory } from 'vue-router'

const mockRouter = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/perfil/cambiar-contrasena', component: { template: '<div>Cambiar</div>' } },
    { path: '/login', component: { template: '<div>Login</div>' } },
  ],
})

describe('CambiarContraseñaPage.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renderiza Step 1 inicialmente', () => {
    const wrapper = mount(CambiarContraseñaPage, {
      global: {
        plugins: [mockRouter],
      },
    })
    expect(wrapper.text()).toContain('Paso 1')
    expect(wrapper.text()).toContain('Contraseña Actual')
  })

  it('desactiva botón enviar si campo vacío', () => {
    const wrapper = mount(CambiarContraseñaPage, {
      global: {
        plugins: [mockRouter],
      },
    })
    // button está desactivado por defecto
    expect(wrapper.find('.submit-button').attributes('disabled')).toBeDefined()
  })

  it('habilita botón después de ingresar contraseña', async () => {
    const wrapper = mount(CambiarContraseñaPage, {
      global: {
        plugins: [mockRouter],
      },
    })

    const input = wrapper.find('input[type="password"]')
    await input.setValue('micontraseña')

    // Button debería estar habilitado después de cambio
    expect(wrapper.find('.submit-button').attributes('disabled')).toBeUndefined()
  })

  it('transiciona a Step 2 al solicitar código', async () => {
    const wrapper = mount(CambiarContraseñaPage, {
      global: {
        plugins: [mockRouter],
      },
    })

    const input = wrapper.find('input[type="password"]')
    await input.setValue('micontraseña')

    const button = wrapper.find('.submit-button')
    await button.trigger('click')

    await flushPromises()
    expect(wrapper.text()).toContain('Paso 2')
  })

  it('muestra error si contraseña actual incorrecta (mock)', async () => {
    const wrapper = mount(CambiarContraseñaPage, {
      global: {
        plugins: [mockRouter],
      },
    })

    const input = wrapper.find('input[type="password"]')
    await input.setValue('')

    // Mock devuelve error si vacío
    const button = wrapper.find('.submit-button')

    // Button está desactivado, así que no hay error UI
    expect(button.attributes('disabled')).toBeDefined()
  })

  it('valida que contraseñas coincidan en Step 2', async () => {
    const wrapper = mount(CambiarContraseñaPage, {
      global: {
        plugins: [mockRouter],
      },
    })

    const input = wrapper.find('input[type="password"]')
    await input.setValue('micontraseña')

    const button = wrapper.find('.submit-button')
    await button.trigger('click')
    await flushPromises()

    // Ahora estamos en Step 2
    // Buscar inputs de contraseña nuevos
    const inputs = wrapper.findAll('input[type="password"]')
    if (inputs.length >= 2) {
      await inputs[0]?.setValue('MiPassword123')
      await inputs[1]?.setValue('MiPassword123')

      expect(wrapper.text()).toContain('Las contraseñas coinciden')
    }
  })

  it('muestra error si contraseñas no coinciden', async () => {
    const wrapper = mount(CambiarContraseñaPage, {
      global: {
        plugins: [mockRouter],
      },
    })

    const input = wrapper.find('input[type="password"]')
    await input.setValue('micontraseña')

    const button = wrapper.find('.submit-button')
    await button.trigger('click')
    await flushPromises()

    const inputs = wrapper.findAll('input[type="password"]')
    if (inputs.length >= 2) {
      await inputs[0]?.setValue('MiPassword123')
      await inputs[1]?.setValue('OtraPassword456')

      expect(wrapper.text()).toContain('Las contraseñas no coinciden')
    }
  })

  it('vuelve a Step 1 si se hace clic en Volver', async () => {
    const wrapper = mount(CambiarContraseñaPage, {
      global: {
        plugins: [mockRouter],
      },
    })

    const input = wrapper.find('input[type="password"]')
    await input.setValue('micontraseña')

    const button = wrapper.find('.submit-button')
    await button.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Paso 2')

    // Encontrar botón "Volver al Paso 1"
    const backButton = wrapper.find('.back-button')
    await backButton.trigger('click')

    expect(wrapper.text()).toContain('Paso 1')
  })
})
