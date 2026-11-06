import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  ALCANCE_PERMISO_MCP,
  TEXTO_ACEPTACION_CLIENTE,
  TEXTO_ACEPTACION_SUPERADMIN,
} from '@/core/constants/aceptacionMcp'
import GuiaConexionMcpClaude from '@/features/perfil/components/GuiaConexionMcpClaude.vue'

describe('features/perfil/components/GuiaConexionMcpClaude.vue (#52)', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('T1: con el flag apagado (por defecto) no renderiza la guía', () => {
    vi.stubEnv('VITE_FEATURE_GUIA_MCP', '')
    const wrapper = mount(GuiaConexionMcpClaude)

    expect(wrapper.find('[data-test="guia-conexion-mcp-claude"]').exists()).toBe(false)
    expect(wrapper.html()).toBe('<!--v-if-->')
  })

  it('T2: con el flag encendido y VITE_MCP_URL absoluta muestra la dirección del servidor MCP en el paso 1', () => {
    vi.stubEnv('VITE_FEATURE_GUIA_MCP', 'true')
    vi.stubEnv('VITE_MCP_URL', 'https://api.datamaq.com.ar/mcp/')
    const wrapper = mount(GuiaConexionMcpClaude)

    expect(wrapper.find('[data-test="guia-conexion-mcp-claude"]').exists()).toBe(true)
    const pasos = wrapper.findAll('[data-test="guia-pasos-mcp"] li')
    expect(pasos).toHaveLength(3)
    expect(wrapper.text()).toContain('conector')
    expect(wrapper.text()).toContain('https://api.datamaq.com.ar/mcp/')
    expect(wrapper.text()).not.toContain('URL del conector no configurada')
    expect(wrapper.text()).toContain('Autorizar Conexión')
  })

  it('T2b: con VITE_API_URL absoluta y sin VITE_MCP_URL deriva ${VITE_API_URL}/mcp/', () => {
    vi.stubEnv('VITE_FEATURE_GUIA_MCP', 'true')
    vi.stubEnv('VITE_MCP_URL', '')
    vi.stubEnv('VITE_API_URL', 'https://api.datamaq.com.ar')
    const wrapper = mount(GuiaConexionMcpClaude)

    expect(wrapper.text()).toContain('https://api.datamaq.com.ar/mcp/')
    expect(wrapper.text()).not.toContain('URL del conector no configurada')
  })

  it('T2c: con VITE_MCP_URL y VITE_API_URL vacías muestra aviso y NUNCA una ruta relativa', () => {
    vi.stubEnv('VITE_FEATURE_GUIA_MCP', 'true')
    vi.stubEnv('VITE_MCP_URL', '')
    vi.stubEnv('VITE_API_URL', '')
    const wrapper = mount(GuiaConexionMcpClaude)

    expect(wrapper.text()).toContain('URL del conector no configurada')
    expect(wrapper.text()).not.toContain('/mcp')
    expect(wrapper.find('[data-test="guia-pasos-mcp"] code').exists()).toBe(false)
  })

  it('T3: menciona Claude y ChatGPT, y no pide ni nombra un token personal', () => {
    vi.stubEnv('VITE_FEATURE_GUIA_MCP', 'true')
    const wrapper = mount(GuiaConexionMcpClaude)

    expect(wrapper.text()).toContain('Claude')
    expect(wrapper.text()).toContain('ChatGPT')
    expect(wrapper.text()).not.toContain('Copiar Token')
    expect(wrapper.text()).not.toContain('token personal')
    expect(wrapper.text()).not.toContain('claude_desktop_config.json')
  })

  it('T4: muestra el texto de aceptación del cliente, no [Pendiente]', () => {
    vi.stubEnv('VITE_FEATURE_GUIA_MCP', 'true')
    const wrapper = mount(GuiaConexionMcpClaude, { props: { rol: 'operador' } })

    expect(wrapper.find('[data-test="texto-aceptacion-mcp"]').text()).toBe(TEXTO_ACEPTACION_CLIENTE)
    expect(wrapper.find('[data-test="alcance-permiso-mcp"]').text()).toBe(ALCANCE_PERMISO_MCP)
    expect(wrapper.text()).not.toContain('[Pendiente]')
  })

  it('T5: con rol superadmin muestra el texto que dice que recibe datos de todas las organizaciones', () => {
    vi.stubEnv('VITE_FEATURE_GUIA_MCP', 'true')
    const wrapper = mount(GuiaConexionMcpClaude, { props: { rol: 'superadmin' } })

    expect(wrapper.find('[data-test="texto-aceptacion-mcp"]').text()).toBe(
      TEXTO_ACEPTACION_SUPERADMIN,
    )
    expect(wrapper.text()).toContain('todas las organizaciones')
  })

  it('T6: ningún texto de la guía afirma corte inmediato, inscripción ante la AAIP ni solo lectura', () => {
    vi.stubEnv('VITE_FEATURE_GUIA_MCP', 'true')
    const wrapper = mount(GuiaConexionMcpClaude, { props: { rol: 'superadmin' } })
    const texto = wrapper.text()

    expect(texto).not.toMatch(/corte inmediato/i)
    expect(texto).not.toMatch(/AAIP/)
    expect(texto).not.toMatch(/solo lectura/i)
    expect(texto).toContain('No garantizamos que una conexión ya abierta se corte al instante')
  })
})
