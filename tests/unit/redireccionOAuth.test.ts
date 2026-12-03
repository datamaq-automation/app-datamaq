import { describe, expect, it, vi } from 'vitest'
import { validarUrlRedireccion } from '@/core/services/redireccionOAuth'
import * as logger from '@/shared/utils/logger'

describe('validarUrlRedireccion (#139)', () => {
  it.each([
    'https://claude.ai/api/mcp/oauth/callback?code=abc&state=xyz',
    'http://localhost:5173/callback?code=abc',
    'HTTPS://claude.ai/callback',
  ])('acepta la URL http(s) %s', (url) => {
    expect(validarUrlRedireccion(url)).toEqual({ ok: true })
  })

  it.each([
    'javascript:alert(document.cookie)',
    'JavaScript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox("x")',
    'file:///etc/passwd',
    'ftp://ejemplo.com/archivo',
  ])('rechaza el esquema no permitido en %s', (url) => {
    expect(validarUrlRedireccion(url)).toEqual({ ok: false, motivo: 'esquema_no_permitido' })
  })

  it('rechaza una cadena que no es una URL absoluta', () => {
    expect(validarUrlRedireccion('no-es-una-url')).toEqual({ ok: false, motivo: 'invalida' })
    expect(validarUrlRedireccion('')).toEqual({ ok: false, motivo: 'invalida' })
  })

  it('por defecto no admite ningún esquema de app nativa', () => {
    expect(validarUrlRedireccion('miapp://callback?code=abc')).toEqual({
      ok: false,
      motivo: 'esquema_no_permitido',
    })
  })

  it('admite un esquema de app nativa solo si está en la configuración recibida', () => {
    expect(validarUrlRedireccion('miapp://callback?code=abc', ['miapp'])).toEqual({ ok: true })
    expect(validarUrlRedireccion('otraapp://callback', ['miapp'])).toEqual({
      ok: false,
      motivo: 'esquema_no_permitido',
    })
  })

  it('nunca admite javascript: aunque aparezca en la configuración', () => {
    // La configuración nativa es de la app; no debe poder habilitar esquemas peligrosos.
    expect(validarUrlRedireccion('javascript:alert(1)', ['javascript'])).toEqual({
      ok: false,
      motivo: 'esquema_no_permitido',
    })
  })

  it('registra logWarn sin exponer la URL cuando falla el parseo', () => {
    const spyWarn = vi.spyOn(logger, 'logWarn').mockImplementation(() => {})

    const res = validarUrlRedireccion('url-invalida-con-token-secreto-123')

    expect(res).toEqual({ ok: false, motivo: 'invalida' })
    expect(spyWarn).toHaveBeenCalledWith(
      'oauth:redireccion:url_invalida',
      expect.objectContaining({ error: expect.any(String) }),
    )
    expect(JSON.stringify(spyWarn.mock.calls[0]?.[1])).not.toContain('token-secreto-123')
    spyWarn.mockRestore()
  })
})
