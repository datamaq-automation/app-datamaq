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
  /**
   * Energía que midió el medidor de la distribuidora (solo en documentos de potencia). No es
   * energía facturada: `energiaFacturadaKwh` sigue en `null` en esos documentos.
   */
  energiaRegistradaPuntaKwh: number | null
  energiaRegistradaRestoKwh: number | null
  energiaRegistradaValleKwh: number | null
  energiaRegistradaTotalKwh: number | null
  energiaReactivaPuntaKvarh: number | null
  energiaReactivaRestoKvarh: number | null
  energiaReactivaValleKvarh: number | null
  potenciaAdquiridaMemKw: number | null
  importePotenciaMemArs: number | null
  importeAdicionalesMemArs: number | null
  importeTransporteMemArs: number | null
  importeOtrosCargosMemArs: number | null
  importeNetoArs: number | null
  importeImpuestosArs: number | null
  valorEnergiaIntegralArsKwh: number | null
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
  /**
   * Suma del importe total de los documentos presentes en este período (cada documento trae su
   * propio total de factura completo, no solo la porción de energía/potencia).
   */
  importeTotalArs: number
  valorEnergiaArsKwhPromedio: number | null
  /**
   * Energía que midió el medidor de la distribuidora (viene en el documento de potencia). **No**
   * es energía facturada ni se suma con `energiaFacturadaKwh` (D5 de la decisión 2026-09-28).
   */
  energiaRegistradaPuntaKwh: number | null
  energiaRegistradaRestoKwh: number | null
  energiaRegistradaValleKwh: number | null
  energiaRegistradaTotalKwh: number | null
  energiaReactivaPuntaKvarh: number | null
  energiaReactivaRestoKvarh: number | null
  energiaReactivaValleKvarh: number | null
  potenciaAdquiridaMemKw: number | null
  importePotenciaMemArs: number | null
  importeAdicionalesMemArs: number | null
  importeTransporteMemArs: number | null
  importeOtrosCargosMemArs: number | null
  importeNetoArs: number | null
  importeImpuestosArs: number | null
  valorEnergiaIntegralArsKwh: number | null
  /** Subtotal neto servicio eléctrico EDELAP (distribuidora MT) */
  importeNetoPotenciaArs: number | null
  /** Impuestos y tasas provinciales/municipales EDELAP */
  importeImpuestosPotenciaArs: number | null
  /** Importe total a pagar EDELAP */
  importeTotalPotenciaArs: number | null
  /** Subtotal neto abastecimiento CAMMESA (energía MEM) */
  importeNetoEnergiaArs: number | null
  /** Impuestos y gravámenes CAMMESA (IVA 27% + FNEE) */
  importeImpuestosEnergiaArs: number | null
  /** Importe total liquidación mayorista CAMMESA */
  importeTotalEnergiaArs: number | null
  /** Costo eléctrico consolidado mensual de la planta (suma de totales) */
  importeTotalConsolidadoArs: number
  /** Comprobantes crudos originales del período */
  documentos: FacturaDistribuidoraDocumentoDTO[]
}

export interface CostoEstimadoDTO {
  plantaId: string
  periodoActual: string
  kwhConsumidoPeriodoActual: number | null
  valorEnergiaArsKwhPromedio: number | null
  costoEnergiaArs: number | null
  periodoFacturaOrigen: string | null
  avisoTarifaDesactualizada: boolean
  costoPotenciaArs: number | null
  motivoPotenciaSinDato: string | null
  motivoEnergySinDato: string | null
  fechaFacturaUltimaEnergiaArs: string | null
  costoEstimadoHabilitado: boolean
  motivoCostoNoDisponible: string | null
}
