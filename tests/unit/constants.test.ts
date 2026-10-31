import { describe, expect, it } from 'vitest'

import {
  CONTACTO_PRIVACIDAD_EMAIL,
  LEGAL_URL,
  PRIVACIDAD_URL,
  SITIO_URL,
  TERMINOS_URL,
  esUrlAbsoluta,
  resolverMcpUrl,
} from '@/shared/config/constants'

describe('shared/config/constants', () => {
  it('expone la URL del sitio institucional como constante de marca', () => {
    expect(SITIO_URL).toBe('https://datamaq.com.ar')
  })

  it('expone URLs canónicas para Términos de Servicio y Privacidad (Ley 25.326)', () => {
    expect(LEGAL_URL).toBe('https://datamaq.com.ar/legal')
    expect(TERMINOS_URL).toBe('https://datamaq.com.ar/legal#terminos')
    expect(PRIVACIDAD_URL).toBe('https://datamaq.com.ar/legal#privacidad')
    expect(CONTACTO_PRIVACIDAD_EMAIL).toBe('info@datamaq.com.ar')
  })

  describe('esUrlAbsoluta (#67)', () => {
    it('reconoce http:// y https:// como absolutas', () => {
      expect(esUrlAbsoluta('https://api.datamaq.com.ar')).toBe(true)
      expect(esUrlAbsoluta('http://localhost:8000')).toBe(true)
      expect(esUrlAbsoluta('HTTPS://API.DATAMAQ.COM.AR')).toBe(true)
    })

    it('rechaza rutas relativas, vacías o nulas', () => {
      expect(esUrlAbsoluta('/mcp')).toBe(false)
      expect(esUrlAbsoluta('api/v1')).toBe(false)
      expect(esUrlAbsoluta('')).toBe(false)
      expect(esUrlAbsoluta(undefined)).toBe(false)
      expect(esUrlAbsoluta(null)).toBe(false)
    })
  })

  describe('resolverMcpUrl (#67)', () => {
    it('prioriza VITE_MCP_URL si está definida y es absoluta', () => {
      const url = resolverMcpUrl('https://api.datamaq.com.ar/mcp/', 'https://otra-api.com')
      expect(url).toBe('https://api.datamaq.com.ar/mcp/')
    })

    it('deriva de VITE_API_URL solo si es absoluta y VITE_MCP_URL no está definida', () => {
      const url = resolverMcpUrl('', 'https://api.datamaq.com.ar')
      expect(url).toBe('https://api.datamaq.com.ar/mcp/')
    })

    it('deriva de VITE_API_URL removiendo barras finales duplicadas', () => {
      const url = resolverMcpUrl(undefined, 'https://api.datamaq.com.ar///')
      expect(url).toBe('https://api.datamaq.com.ar/mcp/')
    })

    it('retorna null si ambas están vacías o son relativas', () => {
      expect(resolverMcpUrl('', '')).toBeNull()
      expect(resolverMcpUrl('/mcp', '/api')).toBeNull()
      expect(resolverMcpUrl(undefined, undefined)).toBeNull()
    })

    it('rechaza VITE_MCP_URL relativa y cae a VITE_API_URL absoluta si existe', () => {
      const url = resolverMcpUrl('/mcp-relativo', 'https://api.datamaq.com.ar')
      expect(url).toBe('https://api.datamaq.com.ar/mcp/')
    })
  })
})
