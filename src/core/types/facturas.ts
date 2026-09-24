/**
 * Contrato real de `datamaq-telemetry` (reconciliado 2026-09-24, ver specs/factura-distribuidora.md
 * §2.2 de este repo y el bloque `datamaq-telemetry` de la spec del padre). Reemplaza el DTO
 * provisorio: la potencia y su valor vienen discriminados Punta / Fuera de Punta (tarifa de media
 * tensión), no como escalar único, y la energía facturada viene en kWh, no en MWh.
 */
export interface FacturaDistribuidoraDTO {
  id: string
  plantaId: string
  periodo: string
  distribuidora: string
  numeroFactura: string
  tarifa: string
  diasFacturados: number
  energiaActivaPuntaKwh: number
  energiaActivaRestoKwh: number
  energiaActivaValleKwh: number
  energiaFacturadaKwh: number
  potenciaContratadaPuntaKw: number
  potenciaContratadaFueraPuntaKw: number
  potenciaAdquiridaPuntaKw: number
  potenciaAdquiridaFueraPuntaKw: number
  potenciaExcedidaPuntaKw: number
  potenciaExcedidaFueraPuntaKw: number
  importePotenciaArs: number
  importeEnergiaArs: number
  importeTotalArs: number
  valorEnergiaArsKwhPromedio: number
}
