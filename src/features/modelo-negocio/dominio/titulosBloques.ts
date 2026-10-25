import type { ClaveBloqueCanvas } from '@/core/schemas/modeloNegocio'

/** Títulos visibles de los 9 bloques del Business Model Canvas. */
export const TITULOS_BLOQUE_CANVAS: Record<ClaveBloqueCanvas, string> = {
  segmentos_clientes: 'Segmentos de clientes',
  propuesta_valor: 'Propuesta de valor',
  canales: 'Canales',
  relacion_clientes: 'Relación con clientes',
  fuentes_ingreso: 'Fuentes de ingreso',
  recursos_clave: 'Recursos clave',
  actividades_clave: 'Actividades clave',
  socios_clave: 'Socios clave',
  estructura_costos: 'Estructura de costos',
}
