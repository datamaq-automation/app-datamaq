import type { FacturaDistribuidoraDocumentoDTO, FacturaPeriodoDTO } from '@/core/types/facturas'

/**
 * Combina los documentos de energía y potencia de un mismo período (pueden ser dos proveedores
 * distintos, ej. distribuidora potencia + CAMMESA energía) en una sola fila por período para la UI. Un período
 * con un solo documento cargado queda con los campos del otro tipo en `null`, nunca en `0`
 * (0 kW/kWh sería un dato falso, no la ausencia del dato).
 */
export function agruparFacturasPorPeriodo(
  documentos: FacturaDistribuidoraDocumentoDTO[],
): FacturaPeriodoDTO[] {
  const porPeriodo = new Map<string, FacturaDistribuidoraDocumentoDTO[]>()
  for (const doc of documentos) {
    const grupo = porPeriodo.get(doc.periodo) ?? []
    grupo.push(doc)
    porPeriodo.set(doc.periodo, grupo)
  }

  return Array.from(porPeriodo.entries()).map(([periodo, docs]) => {
    const energia = docs.find((d) => d.tipoDato === 'energia') ?? null
    const potencia = docs.find((d) => d.tipoDato === 'potencia') ?? null
    // El grupo siempre tiene al menos un documento (se creó al empujar el primero).
    const plantaId = docs[0]!.plantaId

    return {
      id: `${plantaId}-${periodo}`,
      plantaId,
      periodo,
      proveedorEnergia: energia?.proveedor ?? null,
      proveedorPotencia: potencia?.proveedor ?? null,
      numeroFacturaEnergia: energia?.numeroFactura ?? null,
      numeroFacturaPotencia: potencia?.numeroFactura ?? null,
      tarifa: potencia?.tarifa ?? energia?.tarifa ?? null,
      diasFacturados: potencia?.diasFacturados ?? energia?.diasFacturados ?? null,
      energiaActivaPuntaKwh: energia?.energiaActivaPuntaKwh ?? null,
      energiaActivaRestoKwh: energia?.energiaActivaRestoKwh ?? null,
      energiaActivaValleKwh: energia?.energiaActivaValleKwh ?? null,
      energiaFacturadaKwh: energia?.energiaFacturadaKwh ?? null,
      potenciaContratadaPuntaKw: potencia?.potenciaContratadaPuntaKw ?? null,
      potenciaContratadaFueraPuntaKw: potencia?.potenciaContratadaFueraPuntaKw ?? null,
      potenciaAdquiridaPuntaKw: potencia?.potenciaAdquiridaPuntaKw ?? null,
      potenciaAdquiridaFueraPuntaKw: potencia?.potenciaAdquiridaFueraPuntaKw ?? null,
      potenciaExcedidaPuntaKw: potencia?.potenciaExcedidaPuntaKw ?? null,
      potenciaExcedidaFueraPuntaKw: potencia?.potenciaExcedidaFueraPuntaKw ?? null,
      importePotenciaArs: potencia?.importePotenciaArs ?? null,
      importeEnergiaArs: energia?.importeEnergiaArs ?? null,
      importeTotalArs: docs.reduce((suma, d) => suma + d.importeTotalArs, 0),
      valorEnergiaArsKwhPromedio: energia?.valorEnergiaArsKwhPromedio ?? null,
      // La registrada sale solo del documento de potencia y nunca rellena la facturada.
      energiaRegistradaPuntaKwh: potencia?.energiaRegistradaPuntaKwh ?? null,
      energiaRegistradaRestoKwh: potencia?.energiaRegistradaRestoKwh ?? null,
      energiaRegistradaValleKwh: potencia?.energiaRegistradaValleKwh ?? null,
      energiaRegistradaTotalKwh: potencia?.energiaRegistradaTotalKwh ?? null,
      energiaReactivaPuntaKvarh: potencia?.energiaReactivaPuntaKvarh ?? null,
      energiaReactivaRestoKvarh: potencia?.energiaReactivaRestoKvarh ?? null,
      energiaReactivaValleKvarh: potencia?.energiaReactivaValleKvarh ?? null,
      // Desglose regulatorio mayorista del MEM (desde el documento de energía de CAMMESA)
      potenciaAdquiridaMemKw: energia?.potenciaAdquiridaMemKw ?? null,
      importePotenciaMemArs: energia?.importePotenciaMemArs ?? null,
      importeAdicionalesMemArs: energia?.importeAdicionalesMemArs ?? null,
      importeTransporteMemArs: energia?.importeTransporteMemArs ?? null,
      importeOtrosCargosMemArs: energia?.importeOtrosCargosMemArs ?? null,
      importeNetoArs: energia?.importeNetoArs ?? null,
      importeImpuestosArs: energia?.importeImpuestosArs ?? null,
      valorEnergiaIntegralArsKwh: energia?.valorEnergiaIntegralArsKwh ?? null,
      // Partidas segregadas independientes por proveedor
      importeNetoPotenciaArs: potencia?.importeNetoArs ?? null,
      importeImpuestosPotenciaArs: potencia?.importeImpuestosArs ?? null,
      importeTotalPotenciaArs: potencia?.importeTotalArs ?? null,
      importeNetoEnergiaArs: energia?.importeNetoArs ?? null,
      importeImpuestosEnergiaArs: energia?.importeImpuestosArs ?? null,
      importeTotalEnergiaArs: energia?.importeTotalArs ?? null,
      importeTotalConsolidadoArs: docs.reduce((suma, d) => suma + d.importeTotalArs, 0),
      documentos: [...docs],
    }
  })
}
