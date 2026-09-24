import type { LayoutGrafico } from '@/shared/charts/layout'

export interface NivelEjeY {
  valor: number
  etiqueta: string
  y: number
}

export interface MarcaEjeX {
  x: number
  etiqueta: string
}

export interface OpcionesBarraSlot {
  anchoBarraRatio?: number
  minBarWidth?: number
  maxBarWidth?: number
  minHeight?: number
}

/**
 * Redondea un valor máximo a una cifra limpia (múltiplo de potencia de 10) con margen.
 */
export function redondearMaximoLimpio(
  valorMaximoBruto: number,
  baseMinima: number = 100,
  margen: number = 1.15,
): number {
  const base = valorMaximoBruto > 0 ? valorMaximoBruto * margen : baseMinima
  const magnitud = Math.pow(10, Math.floor(Math.log10(base)))
  return Math.ceil(base / magnitud) * magnitud
}

/**
 * Techo del eje Y con una referencia externa (p. ej. el P99 de potencia que informa el backend):
 * toma el mayor entre lo visible y la referencia, así dos ventanas distintas comparten escala y
 * una ventana que la supera nunca se recorta. Referencia ausente, no finita o no positiva → mismo
 * resultado que `redondearMaximoLimpio(maximoVisible)`.
 */
export function techoConReferencia(
  maximoVisible: number,
  referencia: number | null,
  baseMinima: number = 100,
): number {
  const ref = referencia !== null && Number.isFinite(referencia) && referencia > 0 ? referencia : 0
  return redondearMaximoLimpio(Math.max(maximoVisible, ref), baseMinima)
}

/**
 * Genera niveles horizontales y coordenadas Y equiespaciadas para la grilla del gráfico.
 */
export function nivelesLinealesY(
  max: number,
  layout: LayoutGrafico,
  formateador: (v: number) => string,
  fracciones: number[] = [0, 0.25, 0.5, 0.75, 1.0],
): NivelEjeY[] {
  return fracciones.map((frac) => {
    const valor = max * frac
    const y = layout.paddingTop + layout.plotHeight - frac * layout.plotHeight
    return {
      valor,
      etiqueta: formateador(valor),
      y,
    }
  })
}

/**
 * Calcula posición y dimensiones (x, y, width, height) para barras asignadas a ranuras (slots).
 */
export function calcularBarrasPorSlot<T>(
  items: T[],
  layout: LayoutGrafico,
  calcularAltura: (item: T) => number,
  opciones: OpcionesBarraSlot = {},
): (T & {
  x: number
  y: number
  width: number
  height: number
  slotX: number
  slotWidth: number
})[] {
  const n = items.length
  if (n === 0) return []

  const ratio = opciones.anchoBarraRatio ?? 0.65
  const minW = opciones.minBarWidth ?? 4
  const maxW = opciones.maxBarWidth ?? 28
  const minH = opciones.minHeight ?? 2

  const slotWidth = layout.plotWidth / n
  const barWidth = Math.min(Math.max(slotWidth * ratio, minW), maxW)

  return items.map((item, i) => {
    const altura = calcularAltura(item)
    const x = layout.paddingLeft + i * slotWidth + (slotWidth - barWidth) / 2
    const y = layout.paddingTop + layout.plotHeight - altura
    return {
      ...item,
      x,
      y,
      width: barWidth,
      height: Math.max(altura, minH),
      slotX: layout.paddingLeft + i * slotWidth,
      slotWidth,
    }
  })
}

/**
 * Genera marcas para el eje X equiespaciadas a lo largo de las ranuras temporales.
 */
export function marcasEquiespaciadas<T>(
  items: T[],
  layout: LayoutGrafico,
  obtenerEtiqueta: (item: T) => string,
  umbralTodos: number = 12,
  cantidadMarcas: number = 5,
): MarcaEjeX[] {
  const n = items.length
  if (n === 0) return []

  const slotWidth = layout.plotWidth / n

  if (n <= umbralTodos) {
    return items.map((item, i) => ({
      x: layout.paddingLeft + i * slotWidth + slotWidth / 2,
      etiqueta: obtenerEtiqueta(item),
    }))
  }

  const paso = (n - 1) / (cantidadMarcas - 1)
  const marcas: MarcaEjeX[] = []
  for (let i = 0; i < cantidadMarcas; i++) {
    const idx = Math.round(i * paso)
    const item = items[idx]
    if (!item) continue
    const x = layout.paddingLeft + idx * slotWidth + slotWidth / 2
    marcas.push({
      x,
      etiqueta: obtenerEtiqueta(item),
    })
  }
  return marcas
}
