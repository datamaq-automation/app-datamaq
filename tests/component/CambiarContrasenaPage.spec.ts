import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import CambiarContrasenaPage from '@/features/perfil/pages/CambiarContrasenaPage.vue'
import OTPInput from '@/features/perfil/components/OTPInput.vue'
import { ApiError, httpClient } from '@/core/http/client'

// Contrato documentado en specs/done/cambio-contrasena-cableado-backend.md §3. El backend real responde
// 503 hasta cargar OTP_HMAC_KEY en el VPS, así que la página se prueba contra `httpClient` mockeado.
vi.mock('@/core/http/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/http/client')>()),
  httpClient: { patch: vi.fn() },
}))

const patchMock = vi.mocked(httpClient.patch)

function montar() {
  return mount(CambiarContrasenaPage)
}

async function llegarAPaso2(wrapper: ReturnType<typeof montar>) {
  patchMock.mockResolvedValueOnce({
    data: { status: 'codigo_enviado', email_destino: 'usua****@example.com' },
  })
  await wrapper.find('#current-password').setValue('mipassword123')
  await wrapper.find('button.submit-button').trigger('click')
  await flushPromises()
}

async function completarPaso2(wrapper: ReturnType<typeof montar>) {
  wrapper.findComponent(OTPInput).vm.$emit('update:value', '1234')
  await wrapper.find('#new-password').setValue('NuevaPassword123')
  await wrapper.find('#confirm-password').setValue('NuevaPassword123')
  await flushPromises()
  await wrapper.find('button.submit-button').trigger('click')
  await flushPromises()
}

describe('CambiarContraseñaPage (cableado al backend, flag apagado por defecto)', () => {
  beforeEach(() => {
    patchMock.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('T5 401 credenciales_invalidas: muestra que la contraseña actual no es correcta y no avanza', async () => {
    const wrapper = montar()
    patchMock.mockRejectedValueOnce(
      new ApiError(
        'Usuario o contraseña incorrectos.',
        401,
        undefined,
        undefined,
        'credenciales_invalidas',
      ),
    )
    await wrapper.find('#current-password').setValue('mal')
    await wrapper.find('button.submit-button').trigger('click')
    await flushPromises()

    expect(wrapper.find('.error-message').text()).toBe('La contraseña actual no es correcta.')
    expect(wrapper.find('#current-password').exists()).toBe(true)
  })

  it('T6 429 con Retry-After de 300 s: muestra "5 min"', async () => {
    const wrapper = montar()
    patchMock.mockRejectedValueOnce(new ApiError('Demasiadas', 429, 300))
    await wrapper.find('#current-password').setValue('x')
    await wrapper.find('button.submit-button').trigger('click')
    await flushPromises()

    expect(wrapper.find('.error-message').text()).toContain('5 min')
  })

  it('T7 503 envio_codigo_no_disponible: muestra el mensaje de envío', async () => {
    const wrapper = montar()
    patchMock.mockRejectedValueOnce(
      new ApiError(
        'No pudimos enviar el código. Intentá más tarde.',
        503,
        undefined,
        undefined,
        'envio_codigo_no_disponible',
      ),
    )
    await wrapper.find('#current-password').setValue('x')
    await wrapper.find('button.submit-button').trigger('click')
    await flushPromises()

    expect(wrapper.find('.error-message').text()).toBe(
      'No pudimos enviar el código. Intentá más tarde.',
    )
  })

  it('T8 503 por falta de OTP_HMAC_KEY: mensaje genérico, sin el detalle técnico', async () => {
    const wrapper = montar()
    patchMock.mockRejectedValueOnce(
      new ApiError('cambio_contrasena_no_disponible: falta OTP_HMAC_KEY', 503),
    )
    await wrapper.find('#current-password').setValue('x')
    await wrapper.find('button.submit-button').trigger('click')
    await flushPromises()

    const texto = wrapper.find('.error-message').text()
    expect(texto).toBe('El cambio de contraseña no está disponible en este momento.')
    expect(texto).not.toMatch(/OTP_HMAC_KEY/)
  })

  it('T9 400 codigo_invalido_o_expirado en confirm: muestra mensaje de código', async () => {
    const wrapper = montar()
    await llegarAPaso2(wrapper)
    patchMock.mockRejectedValueOnce(
      new ApiError(
        'El código es incorrecto o venció.',
        400,
        undefined,
        undefined,
        'codigo_invalido_o_expirado',
      ),
    )
    await completarPaso2(wrapper)

    expect(wrapper.find('.error-message').text()).toBe(
      'El código es incorrecto o venció. Pedí uno nuevo.',
    )
  })

  it('T10 400 contrasena_debil: muestra el detalle de reglas en español', async () => {
    const wrapper = montar()
    await llegarAPaso2(wrapper)
    patchMock.mockRejectedValueOnce(
      new ApiError(
        'La contraseña no cumple con los requisitos de seguridad.',
        400,
        undefined,
        undefined,
        'contrasena_debil',
      ),
    )
    await completarPaso2(wrapper)

    expect(wrapper.find('.error-message').text()).toMatch(/al menos 8 caracteres/)
  })

  it('T11 429 en confirm: muestra el mensaje de intentos', async () => {
    const wrapper = montar()
    await llegarAPaso2(wrapper)
    patchMock.mockRejectedValueOnce(new ApiError('DemasiadosIntentosError', 429))
    await completarPaso2(wrapper)

    expect(wrapper.find('.error-message').text()).toBe(
      'Demasiados intentos. Pedí un código nuevo más tarde.',
    )
  })

  it('T12 200 en confirm: avisa el cierre de sesión local (main.ts lleva a /login)', async () => {
    const wrapper = montar()
    await llegarAPaso2(wrapper)
    patchMock.mockResolvedValueOnce({
      data: { status: 'cambio_exitoso', mensaje: 'Contraseña cambiada' },
    })
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent')
    await completarPaso2(wrapper)

    const eventos = dispatchSpy.mock.calls.map(([evento]) => evento.type)
    expect(eventos).toContain('auth:cambio-contrasena')
    // Sin reintentar con el token anterior: solo se hizo la llamada de confirmación.
    expect(patchMock).toHaveBeenCalledTimes(2)
  })

  it('T13 422 de Pydantic: error de campo y no vuelve a llamar al backend', async () => {
    const wrapper = montar()
    await llegarAPaso2(wrapper)
    patchMock.mockRejectedValueOnce(new ApiError('Datos de entrada inválidos', 422))
    await completarPaso2(wrapper)

    expect(wrapper.find('.error-message').text()).toBe('Revisá los datos ingresados.')
    expect(patchMock).toHaveBeenCalledTimes(2)
  })
})
