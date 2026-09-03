export interface EstiloTooltipPosicion {
  left: string
  top: string
  transform: string
}

/**
 * Calcula el estilo de posición y el vuelco horizontal (flip) del tooltip flotante.
 */
export function posicionarTooltip(
  x: number,
  anchoGrafico: number = 600,
  umbralFlipRatio: number = 0.65,
  topOffset: string = '16px',
): EstiloTooltipPosicion {
  return {
    left: `${x}px`,
    top: topOffset,
    transform: x > anchoGrafico * umbralFlipRatio ? 'translateX(-105%)' : 'translateX(10px)',
  }
}
