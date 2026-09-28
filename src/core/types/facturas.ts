/**
 * Contrato real de `datamaq-telemetry` (reconciliado 2026-09-27, ver
 * specs/factura-distribuidora.md §3 del repo backend). Un documento por proveedor: la potencia
 * (Punta/Fuera de Punta) y la energía (Punta/Resto/Valle) pueden venir facturadas por
 * distribuidoras distintas en el mismo período (ej. distribuidora potencia, CAMMESA energía) — dos
 * documentos con el mismo `periodo`, `tipoDato` distinto, campos del otro tipo en `null`.
 */
export type TipoDatoFactura = 'energia' | 'potencia'

export interface FacturaDistribuidoraDocumentoDTO {
  id: string
  plantaId: string
  periodo: string
  proveedor: string
  tipoDato: TipoDatoFactura
  numeroFactura: string
  importeTotalArs: number
  tarifa: string | null
  diasFacturados: number | null
  energiaActivaPuntaKwh: number | null
  energiaActivaRestoKwh: number | null
  energiaActivaValleKwh: number | null
  energiaActivaTotalKwh: number | null
  energiaFacturadaKwh: number | null
  potenciaContratadaPuntaKw: number | null
  potenciaContratadaFueraPuntaKw: number | null
  potenciaAdquiridaPuntaKw: number | null
  potenciaAdquiridaFueraPuntaKw: number | null
  potenciaExcedidaPuntaKw: number | null
  potenciaExcedidaFueraPuntaKw: number | null
  importePotenciaArs: number | null
  importeEnergiaArs: number | null
  valorEnergiaArsKwhPromedio: number | null
}

/**
 * Vista agregada por período para la UI: combina el documento de energía y el de potencia de un
 * mismo período en una sola fila/barra (un período = un punto en los gráficos y la tabla, igual
 * que antes de conocer el modelo real de dos documentos). Cualquier campo puede faltar si ese
 * período todavía no tiene cargado el documento correspondiente.
 */
export interface FacturaPeriodoDTO {
  id: string
  plantaId: string
  periodo: string
  proveedorEnergia: string | null
  proveedorPotencia: string | null
  numeroFacturaEnergia: string | null
  numeroFacturaPotencia: string | null
  tarifa: string | null
  diasFacturados: number | null
  energiaActivaPuntaKwh: number | null
  energiaActivaRestoKwh: number | null
  energiaActivaValleKwh: number | null
  energiaFacturadaKwh: number | null
  potenciaContratadaPuntaKw: number | null
  potenciaContratadaFueraPuntaKw: number | null
  potenciaAdquiridaPuntaKw: number | null
  potenciaAdquiridaFueraPuntaKw: number | null
  potenciaExcedidaPuntaKw: number | null
  potenciaExcedidaFueraPuntaKw: number | null
  importePotenciaArs: number | null
  importeEnergiaArs: number | null
  /** Suma del importe total de los documentos presentes en este período (cada documento trae su
   * propio total de factura completo, no solo la porción de energía/potencia). */
  importeTotalArs: number
  valorEnergiaArsKwhPromedio: number | null
}
