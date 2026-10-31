import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { SgeDocArticleSchema, obtenerGuiasPorRol, type SgeDocArticle } from '@/core/types/sgeDocs'

// Forma exacta que serializa el backend (datamaq-telemetry, src/application/dtos/sge_dto.py y
// in_memory_documentacion_sge_repository.py). Si el backend cambia los roles, este test debe fallar.
const RESPUESTA_BACKEND_SGE = [
  {
    id: 'sge-op-01',
    titulo: 'Instructivo de operación de tableros',
    categoria: 'operacion',
    rolesPermitidos: ['operador', 'mantenimiento'],
    resumen: 'Pasos para la operación segura del tablero.',
    puntosClave: ['Verificar bloqueo', 'Registrar lecturas'],
    accionesInmediatas: ['Revisar tablero antes de energizar'],
    referenciaIso: 'ISO 50001 — 8.1',
    documentoUrl: '/archivos/sge/IT-EN-03.pdf',
  },
  {
    id: 'sge-pol-01',
    titulo: 'Política energética',
    categoria: 'politica',
    rolesPermitidos: ['operador', 'mantenimiento', 'ingeniero', 'admin'],
    resumen: 'Compromiso de la organización con la eficiencia energética.',
    puntosClave: ['Compromiso de la dirección'],
    accionesInmediatas: ['Difundir la política'],
    referenciaIso: 'ISO 50001 — 5.2',
    documentoUrl: '/archivos/sge/POL-SGE-01.pdf',
  },
  {
    id: 'sge-mto-01',
    titulo: 'Mantenimiento de transformadores',
    categoria: 'mantenimiento',
    rolesPermitidos: ['mantenimiento', 'ingeniero'],
    resumen: 'Plan de mantenimiento preventivo.',
    puntosClave: ['Inspección trimestral'],
    accionesInmediatas: ['Medir temperatura de aceite'],
    referenciaIso: 'ISO 50001 — 7.2',
    documentoUrl: '/archivos/sge/IT-MTO-04.pdf',
  },
  {
    id: 'sge-enre-01',
    titulo: 'Normativa ENRE de calidad de producto',
    categoria: 'normativa_enre',
    rolesPermitidos: ['ingeniero', 'admin'],
    resumen: 'Límites de calidad de producto técnico.',
    puntosClave: ['Armónicos y flicker'],
    accionesInmediatas: ['Verificar THD mensual'],
    referenciaIso: 'ENRE Res. 85/2024',
    documentoUrl: '/archivos/sge/RES-ENRE-85-2024.pdf',
  },
  {
    id: 'sge-enpi-01',
    titulo: 'Metas EnPI 2026',
    categoria: 'metas_enpi',
    rolesPermitidos: ['ingeniero', 'admin'],
    resumen: 'Indicadores de desempeño energético.',
    puntosClave: ['SEC por planta'],
    accionesInmediatas: ['Reportar SEC mensual'],
    referenciaIso: 'ISO 50006 — 6.4',
    documentoUrl: '/archivos/sge/ENPI-REP-2026.pdf',
  },
]

describe('Contrato SGE: catálogo del backend', () => {
  it('acepta la respuesta real del backend con roles admin, operador, mantenimiento e ingeniero (#44)', () => {
    const resultado = z.array(SgeDocArticleSchema).safeParse(RESPUESTA_BACKEND_SGE)
    expect(resultado.success).toBe(true)
  })

  it('un rol fuera del enum rompe el array completo, por eso el catálogo remoto caía al local', () => {
    const conRolDesconocido = [
      { ...RESPUESTA_BACKEND_SGE[0], rolesPermitidos: ['rol_inexistente'] },
    ]
    expect(z.array(SgeDocArticleSchema).safeParse(conRolDesconocido).success).toBe(false)
  })

  it('el rol admin recibe las guías del backend que le corresponden', () => {
    const articulos: SgeDocArticle[] = z.array(SgeDocArticleSchema).parse(RESPUESTA_BACKEND_SGE)
    const ids = obtenerGuiasPorRol('admin', articulos).map((a) => a.id)
    expect(ids).toContain('sge-enre-01')
    expect(ids).toContain('sge-enpi-01')
  })

  it('acepta documentoUrl null del backend sin hacer caer el array al catálogo local (#47)', () => {
    const conDocumentoNulo = [
      { ...RESPUESTA_BACKEND_SGE[0], documentoUrl: null },
      RESPUESTA_BACKEND_SGE[1],
    ]
    const resultado = z.array(SgeDocArticleSchema).safeParse(conDocumentoNulo)
    expect(resultado.success).toBe(true)
    expect(resultado.success && resultado.data).toHaveLength(2)
  })
})
