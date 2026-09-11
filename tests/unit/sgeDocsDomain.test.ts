import { describe, expect, it } from 'vitest'
import { SGE_PLANTA_EJEMPLO_CATALOGO } from '@/core/constants/sgePlanta EjemploCatalogo'
import { obtenerGuiasPorRol } from '@/core/types/sgeDocs'

describe('Dominio SGE - Filtrado de Guías por Rol', () => {
  it('retorna guías de operación y política para el rol operador', () => {
    const guias = obtenerGuiasPorRol('operador', SGE_PLANTA_EJEMPLO_CATALOGO)
    expect(guias.length).toBeGreaterThan(0)
    const categorias = guias.map((g) => g.categoria)
    expect(categorias).toContain('operacion')
    expect(categorias).toContain('politica')
  })

  it('retorna guías técnicas de mantenimiento para el rol mantenimiento', () => {
    const guias = obtenerGuiasPorRol('mantenimiento', SGE_PLANTA_EJEMPLO_CATALOGO)
    const ids = guias.map((g) => g.id)
    expect(ids).toContain('sge-mtto-01')
  })

  it('retorna guías normativas y de armónicos para el rol ingeniero', () => {
    const guias = obtenerGuiasPorRol('ingeniero', SGE_PLANTA_EJEMPLO_CATALOGO)
    const ids = guias.map((g) => g.id)
    expect(ids).toContain('sge-ing-01')
  })

  it('retorna guías tarifarias y de gestión para el rol administrador', () => {
    const guias = obtenerGuiasPorRol('administrador', SGE_PLANTA_EJEMPLO_CATALOGO)
    const ids = guias.map((g) => g.id)
    expect(ids).toContain('sge-adm-01')
  })

  it('aplica fallback seguro para usuario sin rol o nulo', () => {
    const guias = obtenerGuiasPorRol(null, SGE_PLANTA_EJEMPLO_CATALOGO)
    expect(guias.length).toBeGreaterThan(0)
    expect(guias[0]?.categoria).toBe('politica')
  })
})
