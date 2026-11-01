import { describe, expect, it } from 'vitest'
import { SGE_DEFAULT_CATALOGO } from '@/core/constants/sgeDefaultCatalogo'
import { SgeRoleLevelSchema, evaluarEstadoSgen, obtenerGuiasPorRol } from '@/core/types/sgeDocs'

describe('Dominio SGE - Filtrado de Guías por Rol', () => {
  it('rechaza el nivel invitado, que ya no existe como rol (#39)', () => {
    expect(SgeRoleLevelSchema.safeParse('invitado').success).toBe(false)
  })

  it('rechaza el rol auditor, retirado por decisión 2026-10-31 (#122)', () => {
    expect(SgeRoleLevelSchema.safeParse('auditor').success).toBe(false)
    expect(SGE_DEFAULT_CATALOGO.flatMap((g) => g.rolesPermitidos)).not.toContain('auditor')
  })

  it('acepta superadmin, que el backend atiende en el listado y la previsualización (#47)', () => {
    expect(SgeRoleLevelSchema.safeParse('superadmin').success).toBe(true)
  })

  it('superadmin ve todo el catálogo SGE, como el backend (listar_todos) (#47)', () => {
    const guias = obtenerGuiasPorRol('superadmin', SGE_DEFAULT_CATALOGO)
    expect(guias.map((g) => g.id)).toEqual(SGE_DEFAULT_CATALOGO.map((g) => g.id))
    expect(guias.length).toBeGreaterThan(
      obtenerGuiasPorRol('operador', SGE_DEFAULT_CATALOGO).length,
    )
  })

  it('el rol superadmin no depende de mayúsculas ni espacios (#47)', () => {
    const guias = obtenerGuiasPorRol(' SuperAdmin ', SGE_DEFAULT_CATALOGO)
    expect(guias.length).toBe(SGE_DEFAULT_CATALOGO.length)
  })

  it('retorna guías de operación y política para el rol operador', () => {
    const guias = obtenerGuiasPorRol('operador', SGE_DEFAULT_CATALOGO)
    expect(guias.length).toBeGreaterThan(0)
    const categorias = guias.map((g) => g.categoria)
    expect(categorias).toContain('operacion')
    expect(categorias).toContain('politica')
  })

  it('retorna guías técnicas de mantenimiento para el rol mantenimiento', () => {
    const guias = obtenerGuiasPorRol('mantenimiento', SGE_DEFAULT_CATALOGO)
    const ids = guias.map((g) => g.id)
    expect(ids).toContain('sge-mtto-01')
  })

  it('retorna guías normativas y de armónicos para el rol ingeniero', () => {
    const guias = obtenerGuiasPorRol('ingeniero', SGE_DEFAULT_CATALOGO)
    const ids = guias.map((g) => g.id)
    expect(ids).toContain('sge-ing-01')
  })

  it('retorna guías tarifarias y de gestión para el rol admin', () => {
    const guias = obtenerGuiasPorRol('admin', SGE_DEFAULT_CATALOGO)
    const ids = guias.map((g) => g.id)
    expect(ids).toContain('sge-adm-01')
  })

  it('aplica fallback seguro para usuario sin rol o nulo', () => {
    const guias = obtenerGuiasPorRol(null, SGE_DEFAULT_CATALOGO)
    expect(guias.length).toBeGreaterThan(0)
    expect(guias[0]?.categoria).toBe('politica')
  })

  it('evaluarEstadoSgen detecta correctamente cuando una instalacion tiene SGEn activo', () => {
    const estado = evaluarEstadoSgen(SGE_DEFAULT_CATALOGO)
    expect(estado.tieneSgenActivo).toBe(true)
    expect(estado.articulos.length).toBe(SGE_DEFAULT_CATALOGO.length)
  })

  it('evaluarEstadoSgen detecta cuando no hay SGEn y provee las pautas universales de eficiencia', () => {
    const estado = evaluarEstadoSgen([])
    expect(estado.tieneSgenActivo).toBe(false)
    expect(estado.articulos.length).toBeGreaterThan(0)
    expect(estado.mensajeEstado).toContain('Telemetría Estándar')
    const ids = estado.articulos.map((a) => a.id)
    expect(ids).toContain('universal-fp-01')
    expect(ids).toContain('universal-aire-01')
  })
})
