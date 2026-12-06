import { beforeEach, describe, expect, it, vi } from 'vitest'

import { httpClient } from '@/core/http/client'
import {
  confirmPasswordChange,
  requestPasswordChangeCode,
} from '@/features/perfil/services/cambiarContrasenaService'

vi.mock('@/core/http/client', () => ({
  httpClient: { patch: vi.fn() },
}))

const patchMock = vi.mocked(httpClient.patch)

describe('features/perfil/services/cambiarContraseñaService', () => {
  beforeEach(() => {
    patchMock.mockReset()
  })

  it('T1 requestPasswordChangeCode envía { password_actual } a la ruta PATCH correcta', async () => {
    patchMock.mockResolvedValue({
      data: { status: 'codigo_enviado', email_destino: 'usua****@example.com' },
    })

    await requestPasswordChangeCode('mipassword123')

    expect(patchMock).toHaveBeenCalledWith('/api/v1/auth/request-password-change-code', {
      password_actual: 'mipassword123',
    })
  })

  it('T2 acepta una respuesta válida sin el campo mensaje', async () => {
    patchMock.mockResolvedValue({
      data: { status: 'codigo_enviado', email_destino: 'usua****@example.com' },
    })

    const respuesta = await requestPasswordChangeCode('mipassword123')

    expect(respuesta.status).toBe('codigo_enviado')
    expect(respuesta.mensaje).toBeUndefined()
  })

  it('T3 una respuesta con forma inválida lanza un error legible, sin el volcado de Zod', async () => {
    patchMock.mockResolvedValue({ data: { status: 'otra_cosa' } })

    const error = await requestPasswordChangeCode('mipassword123').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe(
      'No pudimos procesar la respuesta del servidor. Intentá de nuevo.',
    )
  })

  it('T4 confirmPasswordChange envía codigo, password_nueva y password_nueva_confirm', async () => {
    patchMock.mockResolvedValue({
      data: { status: 'cambio_exitoso', mensaje: 'Contraseña cambiada' },
    })

    await confirmPasswordChange('1234', 'NuevaPassword123', 'NuevaPassword123')

    expect(patchMock).toHaveBeenCalledWith('/api/v1/auth/confirm-password-change', {
      codigo: '1234',
      password_nueva: 'NuevaPassword123',
      password_nueva_confirm: 'NuevaPassword123',
    })
  })
})
