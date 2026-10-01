import { obtenerCostoEstimado } from '@/core/services/facturasService'
import type { CostoEstimadoDTO } from '@/core/types/facturas'

export const costoEstimadoService = {
  async obtenerCostoEstimado(plantaId: string): Promise<CostoEstimadoDTO> {
    return obtenerCostoEstimado(plantaId)
  },
}
