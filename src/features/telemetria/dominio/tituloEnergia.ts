/**
 * src/features/telemetria/dominio/tituloEnergia.ts — Título de la tarjeta de energía según el
 * período que realmente llegó, no solo el pedido.
 */

export type RangoEnergia = '30d' | '12m'

interface PeriodoEnergia {
  energia_activa_neta_kwh: number | null | undefined
}

const PEDIDO: Record<RangoEnergia, { cantidad: number; unidad: string; titulo: string }> = {
  '30d': { cantidad: 30, unidad: 'días', titulo: 'Energía activa (últimos 30 días)' },
  '12m': { cantidad: 12, unidad: 'meses', titulo: 'Energía activa (últimos 12 meses)' },
}

/**
 * El backend acota el pedido por retención sin avisar (sin PRO, 7 días): si llegan menos períodos
 * con energía que los pedidos, el título lo dice en lugar de prometer "últimos 30 días".
 * El primer período sin referencia (`null`) no cuenta: el gráfico tampoco lo dibuja.
 */
export function tituloEnergia(rango: RangoEnergia, energias: readonly PeriodoEnergia[]): string {
  const pedido = PEDIDO[rango]
  const disponibles = energias.filter((e) => typeof e.energia_activa_neta_kwh === 'number').length
  if (disponibles === 0 || disponibles >= pedido.cantidad) return pedido.titulo
  const sufijo = disponibles === 1 ? 'disponible' : 'disponibles'
  return `Energía activa (${disponibles} de ${pedido.cantidad} ${pedido.unidad} ${sufijo})`
}
