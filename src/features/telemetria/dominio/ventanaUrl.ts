/**
 * src/features/telemetria/dominio/ventanaUrl.ts — Ventana temporal del gráfico de potencia ↔ query
 * de la URL (`?periodo=` ancho, `?conta=` instante final). Nombres fijados por el dueño; en la API
 * el mismo concepto es `hours` + `hasta`.
 */

export const HORAS_POR_DEFECTO = 24

const PERIODO_A_HORAS: Record<string, number> = { '1h': 1, '8h': 8, '24h': 24, '7d': 168 }
const HORAS_A_PERIODO: Record<number, string> = { 1: '1h', 8: '8h', 24: '24h', 168: '7d' }

export interface VentanaLeida {
  horas: number
  /** `null` = en vivo. */
  hasta: Date | null
  /** Algún parámetro presente se descartó: la URL hay que normalizarla. */
  invalida: boolean
}

/**
 * Lee la ventana de la query. La URL la puede editar cualquiera: un valor desconocido, una fecha
 * que no se puede interpretar, una fecha futura o un parámetro repetido vuelven al valor por
 * defecto (24 h, en vivo) sin error, y se marca `invalida` para limpiar la URL.
 */
export function leerVentanaDeQuery(
  query: { periodo?: unknown; conta?: unknown },
  ahoraMs: number,
): VentanaLeida {
  let invalida = false
  let horas = HORAS_POR_DEFECTO
  let hasta: Date | null = null

  if (query.periodo !== undefined) {
    const valor = typeof query.periodo === 'string' ? PERIODO_A_HORAS[query.periodo] : undefined
    if (valor === undefined) invalida = true
    else horas = valor
  }
  if (query.conta !== undefined) {
    const fecha = typeof query.conta === 'string' ? new Date(query.conta) : null
    if (fecha === null || Number.isNaN(fecha.getTime()) || fecha.getTime() >= ahoraMs) {
      invalida = true
    } else {
      hasta = fecha
    }
  }
  return { horas, hasta, invalida }
}

/** Query de la ventana sin los valores por defecto, así la URL de siempre no cambia. */
export function ventanaAQuery(
  horas: number,
  hasta: Date | null,
): { periodo?: string; conta?: string } {
  const query: { periodo?: string; conta?: string } = {}
  const periodo = HORAS_A_PERIODO[horas]
  if (periodo !== undefined && horas !== HORAS_POR_DEFECTO) query.periodo = periodo
  if (hasta) query.conta = hasta.toISOString().replace(/\.\d{3}Z$/, 'Z')
  return query
}
