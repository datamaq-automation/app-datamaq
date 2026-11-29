import { z } from 'zod'

/** "YYYY-MM" — período de facturación tal como lo declara la distribuidora (confirmado con datamaq-telemetry). */
export const PeriodoFacturaSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)

/**
 * Un documento de facturación (potencia O energía, nunca ambos): confirmado contra el DTO real
 * de datamaq-telemetry (`FacturaDistribuidoraResponseDTO`, src/application/dtos/sge_dto.py). Un
 * período puede tener dos documentos de proveedores distintos (potencia de la distribuidora, energía
 * de CAMMESA) o uno solo: Planta Alfa en producción tiene solo documentos de potencia de EDELAP. Los campos
 * que no aplican al tipo de documento vienen `null`, no ausentes.
 */
export const FacturaDistribuidoraDocumentoSchema = z.object({
  id: z.string(),
  plantaId: z.string(),
  periodo: PeriodoFacturaSchema,
  proveedor: z.string(),
  tipoDato: z.enum(['energia', 'potencia']),
  numeroFactura: z.string(),
  importeTotalArs: z.number(),
  tarifa: z.string().nullable().default(null),
  diasFacturados: z.number().nullable().default(null),
  energiaActivaPuntaKwh: z.number().nullable().default(null),
  energiaActivaRestoKwh: z.number().nullable().default(null),
  energiaActivaValleKwh: z.number().nullable().default(null),
  energiaActivaTotalKwh: z.number().nullable().default(null),
  energiaFacturadaKwh: z.number().nullable().default(null),
  potenciaContratadaPuntaKw: z.number().nullable().default(null),
  potenciaContratadaFueraPuntaKw: z.number().nullable().default(null),
  potenciaAdquiridaPuntaKw: z.number().nullable().default(null),
  potenciaAdquiridaFueraPuntaKw: z.number().nullable().default(null),
  potenciaExcedidaPuntaKw: z.number().nullable().default(null),
  potenciaExcedidaFueraPuntaKw: z.number().nullable().default(null),
  importePotenciaArs: z.number().nullable().default(null),
  importeEnergiaArs: z.number().nullable().default(null),
  valorEnergiaArsKwhPromedio: z.number().nullable().default(null),
  // Energía que midió el medidor de la distribuidora: viene en el documento de potencia y no es
  // energía facturada. `default(null)` para no romper contra un backend anterior a estos campos.
  energiaRegistradaPuntaKwh: z.number().nullable().default(null),
  energiaRegistradaRestoKwh: z.number().nullable().default(null),
  energiaRegistradaValleKwh: z.number().nullable().default(null),
  energiaRegistradaTotalKwh: z.number().nullable().default(null),
  energiaReactivaPuntaKvarh: z.number().nullable().default(null),
  energiaReactivaRestoKvarh: z.number().nullable().default(null),
  energiaReactivaValleKvarh: z.number().nullable().default(null),
  // Campos regulatorios mayoristas del MEM (documentos emitidos por CAMMESA).
  // `default(null)` para resiliencia ante documentos de potencia o backends previos.
  potenciaAdquiridaMemKw: z.number().nullable().default(null),
  importePotenciaMemArs: z.number().nullable().default(null),
  importeAdicionalesMemArs: z.number().nullable().default(null),
  importeTransporteMemArs: z.number().nullable().default(null),
  importeOtrosCargosMemArs: z.number().nullable().default(null),
  importeNetoArs: z.number().nullable().default(null),
  importeImpuestosArs: z.number().nullable().default(null),
  valorEnergiaIntegralArsKwh: z.number().nullable().default(null),
})

export const CostoEstimadoSchema = z.object({
  plantaId: z.string(),
  periodoActual: PeriodoFacturaSchema,
  kwhConsumidoPeriodoActual: z.number().nullable().default(null),
  valorEnergiaArsKwhPromedio: z.number().nullable().default(null),
  costoEnergiaArs: z.number().nullable().default(null),
  periodoFacturaOrigen: PeriodoFacturaSchema.nullable().default(null),
  avisoTarifaDesactualizada: z.boolean().default(false),
  costoPotenciaArs: z.number().nullable().default(null),
  motivoPotenciaSinDato: z.string().nullable().default(null),
  motivoEnergySinDato: z.string().nullable().default(null),
  fechaFacturaUltimaEnergiaArs: z.string().nullable().default(null),
  // El backend lo envía en false cuando la estructura tarifaria de la planta no permite calcular el costo.
  costoEstimadoHabilitado: z.boolean().default(true),
  motivoCostoNoDisponible: z.string().nullable().default(null),
})
