/**
 * Dominio contable para validación de facturas eléctricas industriales.
 * Regla de balance contable con tolerancia de $1,00 ARS.
 */

export interface ConceptosFactura {
  totalFacturado: number
  cargosPotencia: number
  cargosEnergia: number
  recargoExceso: number
  penalizacionReactiva: number
  otrosImpuestos: number
}

export interface ResultadoBalanceContable {
  sumaConceptos: number
  diferencia: number // totalFacturado - sumaConceptos
  diferenciaAbsoluta: number
  esCuadrado: boolean
  discrepanciaExacta: number
}

export const TOLERANCIA_BALANCE_ARS = 1.0

/**
 * Valida la ecuación contable de la factura:
 * Total Facturado == Cargos Potencia + Cargos Energía + Recargo Exceso + Penalización Reactiva + Otros Impuestos
 * Se permite una tolerancia máxima de redondeo |diferencia| <= 1.00 ARS.
 */
export function validarBalanceContable(
  conceptos: Partial<ConceptosFactura>,
): ResultadoBalanceContable {
  const total = conceptos.totalFacturado ?? 0
  const potencia = conceptos.cargosPotencia ?? 0
  const energia = conceptos.cargosEnergia ?? 0
  const exceso = conceptos.recargoExceso ?? 0
  const reactiva = conceptos.penalizacionReactiva ?? 0
  const impuestos = conceptos.otrosImpuestos ?? 0

  const sumaConceptos = potencia + energia + exceso + reactiva + impuestos
  const diferencia = total - sumaConceptos
  const diferenciaAbsoluta = Math.abs(diferencia)
  const esCuadrado = diferenciaAbsoluta <= TOLERANCIA_BALANCE_ARS

  return {
    sumaConceptos,
    diferencia,
    diferenciaAbsoluta,
    esCuadrado,
    discrepanciaExacta: diferenciaAbsoluta,
  }
}
