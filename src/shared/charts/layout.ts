export interface ConfigLayoutGrafico {
  ancho?: number
  alto?: number
  paddingTop?: number
  paddingBottom?: number
  paddingLeft?: number
  paddingRight?: number
}

export interface LayoutGrafico {
  ancho: number
  alto: number
  paddingTop: number
  paddingBottom: number
  paddingLeft: number
  paddingRight: number
  plotWidth: number
  plotHeight: number
}

/**
 * Calcula las dimensiones del contenedor y el área de trazado útil (plot area)
 * para gráficos SVG cartesianos.
 */
export function crearLayoutGrafico(config: ConfigLayoutGrafico = {}): LayoutGrafico {
  const ancho = config.ancho ?? 600
  const alto = config.alto ?? 240
  const paddingTop = config.paddingTop ?? 20
  const paddingBottom = config.paddingBottom ?? 35
  const paddingLeft = config.paddingLeft ?? 50
  const paddingRight = config.paddingRight ?? 20
  const plotWidth = ancho - paddingLeft - paddingRight
  const plotHeight = alto - paddingTop - paddingBottom

  return {
    ancho,
    alto,
    paddingTop,
    paddingBottom,
    paddingLeft,
    paddingRight,
    plotWidth,
    plotHeight,
  }
}
