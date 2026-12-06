import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { setup2FAMock, activar2FAMock } = vi.hoisted(() => ({
  setup2FAMock: vi.fn(),
  activar2FAMock: vi.fn(),
}))

vi.mock('@/core/services/auth', () => ({
  setup2FA: setup2FAMock,
  activar2FA: activar2FAMock,
}))

import ModalSetup2FA from '@/features/auth/components/ModalSetup2FA.vue'
import * as logger from '@/shared/utils/logger'

describe('features/auth/components/ModalSetup2FA', () => {
  beforeEach(() => {
    setup2FAMock.mockReset()
    activar2FAMock.mockReset()
  })

  it('no renderiza contenido si abierto es false', () => {
    const wrapper = mount(ModalSetup2FA, {
      props: { abierto: false },
    })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('carga datos de setup y renderiza QR, secreto y códigos de respaldo', async () => {
    setup2FAMock.mockResolvedValue({
      secret: 'JBSWY3DPEHPK3PXP',
      uri: 'otpauth://totp/DataMaq:test@datamaq.com.ar?secret=JBSWY3DPEHPK3PXP',
      qr_svg: '<svg id="qr-test"></svg>',
      backup_codes: ['C0D1-G001', 'C0D1-G002'],
    })

    const wrapper = mount(ModalSetup2FA, {
      props: { abierto: true },
    })

    // Esperar a que la promesa se resuelva
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('JBSWY3DPEHPK3PXP')
    })

    expect(wrapper.text()).toContain('C0D1-G001')
    const imgQr = wrapper.find('[data-test="qr-2fa-img"]')
    expect(imgQr.exists()).toBe(true)
    const src = imgQr.attributes('src') ?? ''
    expect(src.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true)
    expect(decodeURIComponent(src)).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(wrapper.find('svg#qr-test').exists()).toBe(false)
  })

  it('activa 2FA al ingresar código válido', async () => {
    setup2FAMock.mockResolvedValue({
      secret: 'JBSWY3DPEHPK3PXP',
      uri: 'otpauth://totp/DataMaq:test@datamaq.com.ar?secret=JBSWY3DPEHPK3PXP',
      qr_svg: '<svg id="qr-test"></svg>',
      backup_codes: ['C0D1-G001'],
    })
    activar2FAMock.mockResolvedValue({ exito: true, mensaje: '2FA activado' })

    const wrapper = mount(ModalSetup2FA, {
      props: { abierto: true },
    })

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('JBSWY3DPEHPK3PXP')
    })

    await wrapper.find('input').setValue('123456')
    const btnActivar = wrapper.findAll('button').find((b) => b.text().includes('Activar 2FA'))
    expect(btnActivar).toBeTruthy()
    await btnActivar?.trigger('click')

    expect(activar2FAMock).toHaveBeenCalledWith({
      secret: 'JBSWY3DPEHPK3PXP',
      codigo: '123456',
      backup_codes: ['C0D1-G001'],
    })
    expect(wrapper.emitted('activado')).toBeTruthy()
    expect(wrapper.emitted('cerrar')).toBeTruthy()
  })

  it('permite copiar secreto y códigos al portapapeles y descargar archivo', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, {
      clipboard: { writeText: writeTextMock },
    })
    const createObjectURLMock = vi.fn().mockReturnValue('blob:test')
    const revokeObjectURLMock = vi.fn()
    window.URL.createObjectURL = createObjectURLMock
    window.URL.revokeObjectURL = revokeObjectURLMock

    setup2FAMock.mockResolvedValue({
      secret: 'JBSWY3DPEHPK3PXP',
      uri: 'otpauth://totp/DataMaq:test@datamaq.com.ar?secret=JBSWY3DPEHPK3PXP',
      qr_svg: '<svg id="qr-test"></svg>',
      backup_codes: ['C0D1-G001', 'C0D1-G002'],
    })

    const wrapper = mount(ModalSetup2FA, {
      props: { abierto: true },
    })

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('JBSWY3DPEHPK3PXP')
    })

    const btnCopiarClave = wrapper.find('[data-test="btn-copiar-clave"]')
    expect(btnCopiarClave.exists()).toBe(true)
    await btnCopiarClave.trigger('click')
    expect(writeTextMock).toHaveBeenCalledWith('JBSWY3DPEHPK3PXP')

    const btnCopiarCodigos = wrapper.find('[data-test="btn-copiar-codigos"]')
    expect(btnCopiarCodigos.exists()).toBe(true)
    await btnCopiarCodigos.trigger('click')
    expect(writeTextMock).toHaveBeenCalledWith('C0D1-G001\nC0D1-G002')

    const btnDescargar = wrapper.find('[data-test="btn-descargar-codigos"]')
    expect(btnDescargar.exists()).toBe(true)
    await btnDescargar.trigger('click')
    expect(createObjectURLMock).toHaveBeenCalled()
    expect(revokeObjectURLMock).toHaveBeenCalled()
  })

  it('muestra mensaje de error si la activación falla', async () => {
    setup2FAMock.mockResolvedValue({
      secret: 'JBSWY3DPEHPK3PXP',
      uri: 'otpauth://totp/DataMaq:test@datamaq.com.ar?secret=JBSWY3DPEHPK3PXP',
      qr_svg: '<svg id="qr-test"></svg>',
      backup_codes: ['C0D1-G001'],
    })
    activar2FAMock.mockRejectedValue(new Error('Código TOTP inválido o expirado'))

    const wrapper = mount(ModalSetup2FA, {
      props: { abierto: true },
    })

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('JBSWY3DPEHPK3PXP')
    })

    await wrapper.find('input').setValue('000000')
    const btnActivar = wrapper.findAll('button').find((b) => b.text().includes('Activar 2FA'))
    await btnActivar?.trigger('click')

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Código TOTP inválido o expirado')
    })
  })

  it('emite evento cerrar al presionar Cerrar o botón ✕', async () => {
    setup2FAMock.mockResolvedValue({
      secret: 'JBSWY3DPEHPK3PXP',
      uri: 'otpauth://totp/DataMaq:test@datamaq.com.ar?secret=JBSWY3DPEHPK3PXP',
      qr_svg: '<svg id="qr-test"></svg>',
      backup_codes: ['C0D1-G001'],
    })

    const wrapper = mount(ModalSetup2FA, {
      props: { abierto: true },
    })

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('JBSWY3DPEHPK3PXP')
    })

    const btnCerrar = wrapper.find('[data-test="btn-cerrar-modal"]')
    expect(btnCerrar.exists()).toBe(true)
    await btnCerrar.trigger('click')
    expect(wrapper.emitted('cerrar')).toBeTruthy()
  })

  it('sanitiza payloads con <script> y atributos on* sin inyectar HTML crudo', async () => {
    setup2FAMock.mockResolvedValue({
      secret: 'JBSWY3DPEHPK3PXP',
      uri: 'otpauth://totp/DataMaq:test@datamaq.com.ar?secret=JBSWY3DPEHPK3PXP',
      qr_svg:
        '<svg onload="alert(1)" viewBox="0 0 10 10"><script>alert(2)</script><rect onclick="alert(3)" width="10" height="10"/><a href="javascript:alert(4)">x</a></svg>',
      backup_codes: ['C0D1-G001'],
    })

    const wrapper = mount(ModalSetup2FA, {
      props: { abierto: true },
    })

    await vi.waitFor(() => {
      expect(wrapper.find('[data-test="qr-2fa-img"]').exists()).toBe(true)
    })

    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.find('svg').exists()).toBe(false)
    const src = wrapper.find('[data-test="qr-2fa-img"]').attributes('src') ?? ''
    const decoded = decodeURIComponent(src)
    expect(decoded).not.toMatch(/<script/i)
    expect(decoded).not.toMatch(/\son[a-z]+\s*=/i)
    expect(decoded).not.toMatch(/javascript:/i)
    expect(decoded).toContain('<rect')
  })

  it('rechaza payloads que no son SVG y registra logWarn sin renderizar imagen', async () => {
    const spyWarn = vi.spyOn(logger, 'logWarn').mockImplementation(() => {})
    setup2FAMock.mockResolvedValue({
      secret: 'JBSWY3DPEHPK3PXP',
      uri: 'otpauth://totp/DataMaq:test@datamaq.com.ar?secret=JBSWY3DPEHPK3PXP',
      qr_svg: '<img src="x" onerror="alert(1)" />',
      backup_codes: ['C0D1-G001'],
    })

    const wrapper = mount(ModalSetup2FA, {
      props: { abierto: true },
    })

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('JBSWY3DPEHPK3PXP')
    })

    expect(wrapper.find('[data-test="qr-2fa-img"]').exists()).toBe(false)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(spyWarn).toHaveBeenCalledWith('auth:2fa:qr_svg_invalido')
    spyWarn.mockRestore()
  })
})
