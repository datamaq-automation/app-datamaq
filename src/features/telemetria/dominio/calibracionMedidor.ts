/** Reglas de «Configurar» para la calibración de un medidor (#328). */

/**
 * `tipo_instalacion` es el uso, no la conexión: con un valor que no sea `CONSUMO`, el backend no evalúa
 * la alarma de TI invertido. Por eso solo se ofrecen estos dos.
 */
export const USOS_INSTALACION: ReadonlyArray<{ valor: string; etiqueta: string }> = [
  { valor: 'CONSUMO', etiqueta: 'Consumo' },
  { valor: 'GENERACION_FV', etiqueta: 'Generación solar' },
]

/** Un valor fuera de la lista se muestra tal cual. */
export function etiquetaUso(valor: string | null | undefined): string {
  if (!valor) return 'Sin dato'
  return USOS_INSTALACION.find((uso) => uso.valor === valor)?.etiqueta ?? valor
}

/** Los que acepta `PATCH /dispositivos/{id}/calibracion`. */
export const ORDENES_FASES = ['R-S-T', 'R-T-S', 'S-R-T', 'S-T-R', 'T-R-S', 'T-S-R'] as const

/** El mínimo que exige el backend. */
export const MINIMO_MOTIVO = 5

export function etiquetaOrden(orden: string | null): string {
  return orden ?? 'Sin definir'
}

export function etiquetaInversion(invertido: boolean): string {
  return invertido ? 'Invertido (180°)' : 'Sin invertir'
}
