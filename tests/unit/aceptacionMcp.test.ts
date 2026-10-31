import { describe, expect, it } from 'vitest'
import {
  ALCANCE_PERMISO_MCP,
  TEXTO_ACEPTACION_CLIENTE,
  TEXTO_ACEPTACION_SUPERADMIN,
  textoAceptacionPorRol,
} from '@/core/constants/aceptacionMcp'

const TEXTOS_NUEVOS = [TEXTO_ACEPTACION_CLIENTE, TEXTO_ACEPTACION_SUPERADMIN, ALCANCE_PERMISO_MCP]

describe('core/constants/aceptacionMcp (#52)', () => {
  it('ningún texto nuevo promete solo lectura, corte inmediato ni inscripción ante la AAIP (T10)', () => {
    const prohibidos = [/solo lectura/i, /corte inmediato/i, /revocación inmediata/i, /AAIP/]
    for (const texto of TEXTOS_NUEVOS) {
      for (const patron of prohibidos) {
        expect(texto, `"${patron.source}" en: ${texto}`).not.toMatch(patron)
      }
    }
  })

  it('el texto del superadmin dice que recibe datos de todas las organizaciones y el proveedor de IA trata los datos bajo sus términos', () => {
    expect(TEXTO_ACEPTACION_SUPERADMIN).toContain('todas las organizaciones')
    expect(TEXTO_ACEPTACION_SUPERADMIN).toContain('bajo sus propios términos')
    expect(TEXTO_ACEPTACION_SUPERADMIN).not.toContain('su propia organización')
  })

  it('el texto del cliente conserva la formulación aprobada y menciona el canvas como dato declarado', () => {
    expect(TEXTO_ACEPTACION_CLIENTE).toContain('solo datos de su propia organización')
    expect(TEXTO_ACEPTACION_CLIENTE).toContain(
      'información de negocio que el propio cliente declaró',
    )
  })

  it('elige el texto del superadmin solo para el rol superadmin, sin importar mayúsculas', () => {
    expect(textoAceptacionPorRol('superadmin')).toBe(TEXTO_ACEPTACION_SUPERADMIN)
    expect(textoAceptacionPorRol(' SuperAdmin ')).toBe(TEXTO_ACEPTACION_SUPERADMIN)
    expect(textoAceptacionPorRol('admin')).toBe(TEXTO_ACEPTACION_CLIENTE)
    expect(textoAceptacionPorRol('operador')).toBe(TEXTO_ACEPTACION_CLIENTE)
    expect(textoAceptacionPorRol(null)).toBe(TEXTO_ACEPTACION_CLIENTE)
  })
})
