import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  ALCANCE_PERMISO_MCP,
  TEXTO_ACEPTACION_CLIENTE,
  TEXTO_ACEPTACION_SUPERADMIN,
} from '@/core/constants/aceptacionMcp'
import * as tokensMcpService from '@/core/services/tokensMcp'
import ModalConectarMcp from '@/shared/ui/ModalConectarMcp.vue'
import * as logger from '@/shared/utils/logger'

describe('shared/ui/ModalConectarMcp.vue (#188)', () => {
  let clickMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.restoreAllMocks()
    clickMock = vi.fn()
    HTMLAnchorElement.prototype.click = clickMock

    window.URL.createObjectURL = vi.fn().mockReturnValue('blob:test')
    window.URL.revokeObjectURL = vi.fn()

    // Mock clipboard
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    })

    // Mock tokens service
    vi.spyOn(tokensMcpService, 'listarTokensMcp').mockResolvedValue([
      {
        id: 'tok-1',
        nombre: 'Token Existente',
        prefijo: 'dmk_live_exis',
        creado_en: '2026-11-01T00:00:00Z',
        ultimo_uso_en: '2026-11-08T00:00:00Z',
      },
    ])
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('T1: no se renderiza si abierto es false', () => {
    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: false },
    })

    expect(wrapper.find('[data-test="modal-conectar-mcp"]').exists()).toBe(false)
  })

  it('T2: se renderiza con abierto=true mostrando el badge Web 1-Clic y la pestaña Web predeterminada', () => {
    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })

    expect(wrapper.find('[data-test="modal-conectar-mcp"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-modal-web-1clic"]').text()).toContain('Web 1-Clic')
    expect(wrapper.find('#modal-mcp-titulo').text()).toContain('Conectar Asistente de IA')
    expect(wrapper.find('[data-test="contenido-tab-web"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="banner-web-cero-friccion"]').text()).toContain(
      'Conexión Directa en la Web',
    )
  })

  it('T2b: en la pestaña Web muestra la URL del conector y botones de acción rápida', async () => {
    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })

    const urlCode = wrapper.find('[data-test="url-conector-web"]')
    expect(urlCode.text()).toBe('https://mcp.datamaq.com.ar/mcp')

    const btnAbrir = wrapper.find('[data-test="btn-abrir-claude-web"]')
    expect(btnAbrir.attributes('href')).toBe('https://claude.ai/settings/integrations')
    expect(btnAbrir.attributes('target')).toBe('_blank')

    const btnCopiar = wrapper.find('[data-test="btn-copiar-url-web"]')
    expect(btnCopiar.exists()).toBe(true)
    await btnCopiar.trigger('click')
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://mcp.datamaq.com.ar/mcp')
  })

  it('T3: en la pestaña Claude Desktop y CLI (Avanzado) muestra el JSON con SSE directo y cabecera Authorization', async () => {
    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })

    await wrapper.find('[data-test="tab-avanzado"]').trigger('click')
    expect(wrapper.find('[data-test="contenido-tab-avanzado"]').exists()).toBe(true)

    const bloqueJson = wrapper.find('[data-test="bloque-codigo-json"]').text()
    expect(bloqueJson).toContain('"url": "https://api.datamaq.com.ar/mcp"')
    expect(bloqueJson).toContain('"Authorization": "Bearer <TOKEN_PAT>"')
    expect(bloqueJson).not.toContain('"command"')
  })

  it('T4: en la subpestaña Claude Code CLI muestra el comando con flag --transport sse', async () => {
    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })

    await wrapper.find('[data-test="tab-avanzado"]').trigger('click')
    await wrapper.find('[data-test="subtab-cli"]').trigger('click')

    expect(wrapper.find('[data-test="contenido-cli-avanzado"]').exists()).toBe(true)
    const comando = wrapper.find('[data-test="bloque-codigo-cli"]').text()
    expect(comando).toContain(
      'claude mcp add --transport sse datamaq https://api.datamaq.com.ar/mcp',
    )
    expect(comando).toContain('-H "Authorization: Bearer <TOKEN_PAT>"')
  })

  it('T5: en la pestaña Prompts Sugeridos muestra las tarjetas normativas de ENRE 303 y 628', async () => {
    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })

    await wrapper.find('[data-test="tab-prompts"]').trigger('click')

    expect(wrapper.find('[data-test="prompt-card-csc"]').text()).toContain('ENRE 303/2025')
    expect(wrapper.find('[data-test="prompt-card-fp"]').text()).toContain('ENRE 628/2024')
    expect(wrapper.find('[data-test="prompt-card-factura"]').text()).toContain('Edelap')

    await wrapper.find('[data-test="btn-copiar-prompt-csc"]').trigger('click')
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('potencia máxima demandada'),
    )
  })

  it('T6: descargar configuración JSON genera un Blob y dispara la descarga', async () => {
    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })

    await wrapper.find('[data-test="tab-avanzado"]').trigger('click')
    await wrapper.find('[data-test="btn-descargar-json"]').trigger('click')
    expect(clickMock).toHaveBeenCalled()
  })

  it('T7: generar token PAT actualiza snippets con el secreto devuelto', async () => {
    vi.spyOn(tokensMcpService, 'crearTokenMcp').mockResolvedValueOnce({
      id: 'tok-nuevo',
      nombre: 'Oficina Central',
      token_secreto: 'dmk_live_nuevo_secreto_super_seguro_123',
    })

    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })

    await wrapper.find('[data-test="tab-tokens"]').trigger('click')

    const inputNombre = wrapper.find('[data-test="input-nombre-token"]')
    await inputNombre.setValue('Oficina Central')
    await wrapper.find('[data-test="btn-crear-token"]').trigger('click')

    expect(tokensMcpService.crearTokenMcp).toHaveBeenCalledWith('Oficina Central')

    // Alerta de token generado
    expect(wrapper.find('[data-test="alerta-token-generado"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="alerta-token-generado"]').text()).toContain(
      'dmk_live_nuevo_secreto_super_seguro_123',
    )

    // Snippet JSON ahora tiene el token nuevo en la pestaña avanzado
    await wrapper.find('[data-test="tab-avanzado"]').trigger('click')
    const bloqueJson = wrapper.find('[data-test="bloque-codigo-json"]').text()
    expect(bloqueJson).toContain('Bearer dmk_live_nuevo_secreto_super_seguro_123')
  })

  it('T8: en la pestaña tokens lista los activos y permite revocación', async () => {
    const spyRevocar = vi.spyOn(tokensMcpService, 'revocarTokenMcp').mockResolvedValueOnce({
      exito: true,
      mensaje: 'Token revocado',
    })

    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })

    await wrapper.find('[data-test="tab-tokens"]').trigger('click')

    expect(wrapper.find('[data-test="item-token-tok-1"]').text()).toContain('Token Existente')

    await wrapper.find('[data-test="btn-revocar-token-tok-1"]').trigger('click')
    expect(spyRevocar).toHaveBeenCalledWith('tok-1')
  })

  it('T9: muestra textos legales y alcance acordes al rol', () => {
    const wrapperCliente = mount(ModalConectarMcp, {
      props: { abierto: true, rol: 'operador' },
    })

    expect(wrapperCliente.find('[data-test="texto-aceptacion-mcp"]').text()).toBe(
      TEXTO_ACEPTACION_CLIENTE,
    )
    expect(wrapperCliente.find('[data-test="alcance-permiso-mcp"]').text()).toBe(
      ALCANCE_PERMISO_MCP,
    )

    const wrapperSuperadmin = mount(ModalConectarMcp, {
      props: { abierto: true, rol: 'superadmin' },
    })

    expect(wrapperSuperadmin.find('[data-test="texto-aceptacion-mcp"]').text()).toBe(
      TEXTO_ACEPTACION_SUPERADMIN,
    )
  })

  it('T10: botón de cierre emite el evento cerrar', async () => {
    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })

    await wrapper.find('[data-test="btn-cerrar-modal"]').trigger('click')
    expect(wrapper.emitted('cerrar')).toBeTruthy()
  })

  it('T11: registra logError y mantiene fallback vacío si listarTokensMcp falla', async () => {
    const spyError = vi.spyOn(logger, 'logError').mockImplementation(() => {})
    vi.spyOn(tokensMcpService, 'listarTokensMcp').mockRejectedValueOnce(
      new Error('Error API tokens'),
    )

    const wrapper = mount(ModalConectarMcp, {
      props: { abierto: true },
    })
    await vi.waitFor(() => {
      expect(spyError).toHaveBeenCalledWith(
        'mcp:modal:error_cargar_tokens',
        expect.objectContaining({ error: 'Error API tokens' }),
      )
    })

    expect(wrapper.find('[data-test="modal-conectar-mcp"]').exists()).toBe(true)
    spyError.mockRestore()
  })
})
