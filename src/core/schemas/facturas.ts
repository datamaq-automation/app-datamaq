import { z } from 'zod'

/** "YYYY-MM" — período de facturación tal como lo declara la distribuidora (confirmado con datamaq-telemetry). */
export const PeriodoFacturaSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)

export const FacturaDistribuidoraSchema = z.object({
  id: z.string(),
  plantaId: z.string(),
  periodo: PeriodoFacturaSchema,
  distribuidora: z.string(),
  numeroFactura: z.string(),
  tarifa: z.string(),
  diasFacturados: z.number(),
  energiaActivaPuntaKwh: z.number(),
  energiaActivaRestoKwh: z.number(),
  energiaActivaValleKwh: z.number(),
  energiaFacturadaKwh: z.number(),
  potenciaContratadaPuntaKw: z.number(),
  potenciaContratadaFueraPuntaKw: z.number(),
  potenciaAdquiridaPuntaKw: z.number(),
  potenciaAdquiridaFueraPuntaKw: z.number(),
  potenciaExcedidaPuntaKw: z.number(),
  potenciaExcedidaFueraPuntaKw: z.number(),
  importePotenciaArs: z.number(),
  importeEnergiaArs: z.number(),
  importeTotalArs: z.number(),
  valorEnergiaArsKwhPromedio: z.number(),
})
