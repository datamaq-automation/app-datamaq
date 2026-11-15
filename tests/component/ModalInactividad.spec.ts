import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import ModalInactividad from '@/features/auth/components/ModalInactividad.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('features/auth/components/ModalInactividad — ISO 9241 / ISA-101 / Issue #74', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('no se visualiza si abierto es false', () => {
    const wrapper = mount(ModalInactividad, {
      props: {
        abierto: false,
        segundosRestantes: 300,
      },
    })

    expect(wrapper.find('[data-test="modal-inactividad"]').exists()).toBe(false)
  })

  it('renderiza estructura accesible, mensaje normativo y cuenta regresiva formateada cuando está abierto', () => {
    const wrapper = mount(ModalInactividad, {
      props: {
        abierto: true,
        segundosRestantes: 185, // 3 min 05 s
      },
    })

    const modal = wrapper.find('[data-test="modal-inactividad"]')
    expect(modal.exists()).toBe(true)
    expect(modal.attributes('role')).toBe('alertdialog')
    expect(modal.attributes('aria-modal')).toBe('true')
    expect(modal.attributes('aria-labelledby')).toBe('titulo-inactividad')
    expect(modal.attributes('aria-describedby')).toBe('desc-inactividad')

    // Mensaje normativo claro exigido en Issue #74
    expect(wrapper.text()).toContain('Tu sesión en la terminal está por expirar por inactividad')

    // Cuenta regresiva mm:ss
    const contador = wrapper.find('[data-test="contador-inactividad"]')
    expect(contador.exists()).toBe(true)
    expect(contador.text()).toBe('03:05')

    // Botón accesible destacado (touch target >= 48px)
    const boton = wrapper.find('[data-test="boton-extender-sesion"]')
    expect(boton.exists()).toBe(true)
    expect(boton.text()).toContain('Continuar trabajando')
    expect(boton.classes()).toContain('min-h-[48px]')
    expect(boton.classes()).toContain('min-w-[48px]')
  })

  it('emite evento extender al presionar el botón Continuar trabajando', async () => {
    const wrapper = mount(ModalInactividad, {
      props: {
        abierto: true,
        segundosRestantes: 60,
      },
    })

    const boton = wrapper.find('[data-test="boton-extender-sesion"]')
    await boton.trigger('click')

    expect(wrapper.emitted('extender')).toHaveLength(1)
  })

  it('funciona de manera reactiva consumiendo useInactividad cuando no se pasan props', async () => {
    const auth = useAuthStore()
    auth.iniciarSesion('operador@planta.com', {
      expira_en: new Date(Date.now() + 28800000).toISOString(),
    })

    const wrapper = mount(ModalInactividad)

    // Inicialmente no está abierto
    expect(wrapper.find('[data-test="modal-inactividad"]').exists()).toBe(false)
  })
})
