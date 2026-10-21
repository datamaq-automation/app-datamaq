import { z } from 'zod'

export const SgeRoleLevelSchema = z.enum([
  'operador',
  'mantenimiento',
  'ingeniero',
  'admin',
  'auditor',
  'superadmin',
])

export type SgeRoleLevel = z.infer<typeof SgeRoleLevelSchema>

export const SgeDocCategorySchema = z.enum([
  'politica',
  'operacion',
  'mantenimiento',
  'normativa_enre',
  'metas_enpi',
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
  documentoUrl: z.string().nullish(),
})

export type SgeDocArticle = z.infer<typeof SgeDocArticleSchema>

export const RegistroCapacitacionSchema = z.object({
  id: z.string(),
  usuarioId: z.string(),
  articuloId: z.string(),
  rolUsuario: z.string(),
  fechaCompletado: z.string(),
  versionDoc: z.string(),
  comentarios: z.string().nullable().optional(),
})

export type RegistroCapacitacion = z.infer<typeof RegistroCapacitacionSchema>

export const EstadoCompetenciasUsuarioSchema = z.object({
  usuarioId: z.string(),
  rolUsuario: z.string(),
  capacitacionesCompletadas: z.array(RegistroCapacitacionSchema),
  capacitacionesPendientes: z.array(SgeDocArticleSchema),
  porcentajeCumplimiento: z.number(),
})

export type EstadoCompetenciasUsuario = z.infer<typeof EstadoCompetenciasUsuarioSchema>

/**
 * Filtra los artículos de la documentación del SGE aplicables según el rol del usuario.
 * Si el rol no se encuentra o es nulo o sin rol, aplica un fallback seguro mostrando guías públicas/políticas.
 */
export function obtenerGuiasPorRol(
  rol: string | null | undefined,
  articulos: SgeDocArticle[],
): SgeDocArticle[] {
  if (!rol) {
    return articulos.filter(
      (a) => a.rolesPermitidos.includes('operador') || a.categoria === 'politica',
    )
  }

  const rolNormalizado = rol.toLowerCase().trim() as SgeRoleLevel

  // El backend le sirve a superadmin el catálogo completo (listar_todos): la UI hace lo mismo.
  if (rolNormalizado === 'superadmin') return articulos

  const filtrados = articulos.filter((a) => {
    return (
      a.rolesPermitidos.includes(rolNormalizado) ||
      a.rolesPermitidos.includes('operador') ||
      a.categoria === 'politica'
    )
  })

  return filtrados.length > 0 ? filtrados : articulos.filter((a) => a.categoria === 'politica')
}

export interface SgeEstadoInstalacion {
  tieneSgenActivo: boolean
  articulos: SgeDocArticle[]
  mensajeEstado?: string
}

export const PAUTAS_UNIVERSALES_EFICIENCIA: SgeDocArticle[] = [
  {
    id: 'universal-fp-01',
    titulo: 'Control del Factor de Potencia (cos φ ≥ 0.95)',
    categoria: 'normativa_enre',
    rolesPermitidos: ['operador', 'mantenimiento', 'ingeniero', 'admin', 'auditor'],
    resumen:
      'Mantener el factor de potencia dentro de la banda contractual ENRE evita recargos del 10% al 40% en la factura eléctrica.',
    puntosClave: [
      'Límite regulatorio nacional ENRE: cos φ ≥ 0.95.',
      'Valores inferiores a 0.95 generan penalizaciones automáticas por energía reactiva inductiva.',
      'La inyección excesiva de reactiva capacitiva hacia la red también está sujeta a penalización.',
    ],
    accionesInmediatas: [
      'Verificar que el indicador de Factor de Potencia en el Dashboard permanezca en zona verde (≥ 0.95).',
      'Informar a mantenimiento si el cos φ cae sostenidamente por debajo de 0.92.',
    ],
    referenciaIso: 'Normativa ENRE / Marco Contractual Distribuidoras',
  },
  {
    id: 'universal-aire-01',
    titulo: 'Gestión y Detección de Fugas en Aire Comprimido',
    categoria: 'operacion',
    rolesPermitidos: ['operador', 'mantenimiento', 'ingeniero'],
    resumen:
      'El aire comprimido es uno de los vectores energéticos más costosos de una industria (hasta el 80% de la energía se disipa en calor).',
    puntosClave: [
      'Una fuga de 3 mm en una línea de 6 bar desperdicia miles de kWh al año.',
      'Compresores funcionando en ciclo de carga/alivio continuo elevan la potencia de base sin producción real.',
    ],
    accionesInmediatas: [
      'Apagar o aislar sectores de aire comprimido al concluir los turnos de producción.',
      'Reportar de inmediato silbidos o acoples defectuosos en mangueras neumáticas.',
    ],
    referenciaIso: 'Buenas Prácticas de Eficiencia Energética Industrial',
  },
  {
    id: 'universal-pico-01',
    titulo: 'Control de Potencia en Horario de Punta (18:00 a 23:00)',
    categoria: 'operacion',
    rolesPermitidos: ['operador', 'mantenimiento', 'admin'],
    resumen:
      'La demanda máxima registrada en horas pico define el cargo por capacidad de suministro contratada.',
    puntosClave: [
      'Evitar el arranque simultáneo de motores pesados durante las horas de mayor tarifa.',
      'Programar tareas de mantenimiento o calentamiento previo fuera de la ventana de punta.',
    ],
    accionesInmediatas: [
      'Supervisar la potencia activa total trifásica antes de iniciar maniobras con cargas mayores a 20 kW.',
    ],
    referenciaIso: 'Régimen Tarifario de Potencia y Demanda Máxima',
  },
]

export function evaluarEstadoSgen(articulos: SgeDocArticle[]): SgeEstadoInstalacion {
  const tieneEspecificos = articulos.some(
    (a) => a.categoria === 'operacion' || a.categoria === 'mantenimiento',
  )

  if (tieneEspecificos) {
    return {
      tieneSgenActivo: true,
      articulos,
    }
  }

  return {
    tieneSgenActivo: false,
    articulos: PAUTAS_UNIVERSALES_EFICIENCIA,
    mensajeEstado:
      'Esta instalación opera en modo Telemetría Estándar sin un SGEn ISO 50001 caracterizado.',
  }
}
