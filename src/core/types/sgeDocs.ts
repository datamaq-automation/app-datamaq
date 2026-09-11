import { z } from 'zod'

export const SgeRoleLevelSchema = z.enum([
  'operador',
  'mantenimiento',
  'ingeniero',
  'administrador',
  'auditor',
  'invitado'
])

export type SgeRoleLevel = z.infer<typeof SgeRoleLevelSchema>

export const SgeDocCategorySchema = z.enum([
  'politica',
  'operacion',
  'mantenimiento',
  'normativa_enre',
  'metas_enpi'
])

export type SgeDocCategory = z.infer<typeof SgeDocCategorySchema>

export const SgeDocArticleSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  categoria: SgeDocCategorySchema,
  rolesPermitidos: z.array(SgeRoleLevelSchema),
  resumen: z.string(),
  puntosClave: z.array(z.string()),
  accionesInmediatas: z.array(z.string()),
  referenciaIso: z.string(),
  documentoUrl: z.string().optional()
})

export type SgeDocArticle = z.infer<typeof SgeDocArticleSchema>

/**
 * Filtra los artículos de la documentación del SGE aplicables según el rol del usuario.
 * Si el rol no se encuentra o es nulo/invitado, aplica un fallback seguro mostrando guías públicas/políticas.
 */
export function obtenerGuiasPorRol(
  rol: string | null | undefined,
  articulos: SgeDocArticle[]
): SgeDocArticle[] {
  if (!rol) {
    return articulos.filter((a) => a.rolesPermitidos.includes('operador') || a.categoria === 'politica')
  }

  const rolNormalizado = rol.toLowerCase().trim() as SgeRoleLevel

  const filtrados = articulos.filter((a) => {
    return (
      a.rolesPermitidos.includes(rolNormalizado) ||
      a.rolesPermitidos.includes('operador') ||
      a.categoria === 'politica'
    )
  })

  return filtrados.length > 0
    ? filtrados
    : articulos.filter((a) => a.categoria === 'politica')
}
