/**
 * Navegación temporal del gráfico de potencia: una ventana tiene **ancho** (`horas`) y
 * **posición** (`hasta`). `hasta === null` es el modo en vivo (ventana móvil anclada a "ahora");
 * un `Date` es el modo histórico (ventana fija `[hasta - horas, hasta]`).
 */

const HORA_MS = 3_600_000

export type DireccionDesplazamiento = 'anterior' | 'siguiente'

/**
 * Desplaza la ventana un ancho completo (D2: 8 h → turno anterior, 7 d → semana anterior). Si el
 * resultado llega al presente, vuelve a vivo (`null`): nunca se pide una ventana en el futuro.
 */
export function desplazarVentana(
  hasta: Date | null,
  horas: number,
  direccion: DireccionDesplazamiento,
  ahoraMs: number,
): Date | null {
  const baseMs = hasta?.getTime() ?? ahoraMs
  const pasoMs = horas * HORA_MS
  const nuevoMs = direccion === 'anterior' ? baseMs - pasoMs : baseMs + pasoMs
  return nuevoMs >= ahoraMs ? null : new Date(nuevoMs)
}

/**
 * ◀ se deshabilita cuando `hasta - horas <= datosDesde` (D3). El corte lo informa el backend; sin
 * corte conocido (`null`) nunca bloquea. No se recalcula la retención en el frontend.
 */
export function puedeRetroceder(
  hasta: Date | null,
  horas: number,
  datosDesde: Date | null,
  ahoraMs: number,
): boolean {
  if (datosDesde === null) return true
  const inicioMs = (hasta?.getTime() ?? ahoraMs) - horas * HORA_MS
  return inicioMs > datosDesde.getTime()
}

/** ▶ solo tiene sentido en modo histórico: en vivo ya se está en el presente (D5). */
export function puedeAvanzar(hasta: Date | null): boolean {
  return hasta !== null
}

function formatearMomento(fecha: Date): string {
  const dia = fecha.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
  const hora = fecha.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  return `${dia} ${hora}`
}

/** Rango de una ventana histórica como `dd/mm HH:mm – dd/mm HH:mm` (hora local, 24 h). */
export function formatearRangoVentana(hasta: Date, horas: number): string {
  const desde = new Date(hasta.getTime() - horas * HORA_MS)
  return `${formatearMomento(desde)} – ${formatearMomento(hasta)}`
}
