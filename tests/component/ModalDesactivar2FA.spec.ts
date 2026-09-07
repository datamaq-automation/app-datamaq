import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { desactivar2FAMock } = vi.hoisted(() => ({
  desactivar2FAMock: vi.fn(),
}))

vi.mock('@/core/services/auth', () => ({
  desactivar2FA: desactivar2FAMock,
}))

import ModalDesactivar2FA from '@/features/auth/components/ModalDesactivar2FA.vue'

describe('features/auth/components/ModalDesactivar2FA', () => {
  beforeEach(() => {
    desactivar2FAMock.mockReset()
  })

  it('no renderiza contenido si abierto es false', () => {
    const wrapper = mount(ModalDesactivar2FA, {
      props: { abierto: false },
    })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('desactiva 2FA al ingresar clave y código actual', async () => {
    desactivar2FAMock.mockResolvedValue({ exito: true, mensaje: '2FA desactivado' })

    const wrapper = mount(ModalDesactivar2FA, {
      props: { abierto: true },
    })

    await wrapper.find('#desactivar-contrasena').setValue('Password123!')
    await wrapper.find('#desactivar-codigo').setValue('654321')
    await wrapper.find('form').trigger('submit')

    expect(desactivar2FAMock).toHaveBeenCalledWith({
      contrasena: 'Password123!',
      codigo: '654321',
    })
    expect(wrapper.emitted('desactivado')).toBeTruthy()
    expect(wrapper.emitted('cerrar')).toBeTruthy()
  })

  it('muestra mensaje de error si la desactivación falla', async () => {
    desactivar2FAMock.mockRejectedValue(new Error('Contraseña o código inválido'))

    const wrapper = mount(ModalDesactivar2FA, {
      props: { abierto: true },
    })

    await wrapper.find('#desactivar-contrasena').setValue('PasswordMal')
    await wrapper.find('#desactivar-codigo').setValue('111111')
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Contraseña o código inválido')
    })
  })

  it('emite cerrar al pulsar Cancelar o botón ✕', async () => {
    const wrapper = mount(ModalDesactivar2FA, {
      props: { abierto: true },
    })

    const btnCancelar = wrapper.findAll('button').find((b) => b.text().includes('Cancelar'))
    await btnCancelar?.trigger('click')
    expect(wrapper.emitted('cerrar')).toBeTruthy()
  })
})
