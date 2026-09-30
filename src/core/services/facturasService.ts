import { httpClient } from '@/core/http/client'
import { CostoEstimadoSchema, FacturaDistribuidoraDocumentoSchema } from '@/core/schemas/facturas'
import { parsearLista } from '@/core/schemas/parseo'
import type { CostoEstimadoDTO, FacturaPeriodoDTO } from '@/core/types/facturas'
import { agruparFacturasPorPeriodo } from '@/core/dominio/agruparFacturas'

/**
 * Solo lectura: la carga de facturas es un flujo GitOps del lado de `datamaq-telemetry`
 * (script CLI que parsea el PDF y deja el YAML para revisión humana y commit), no un endpoint de
 * escritura — decisión ya tomada y confirmada (`RepositorioOrganizacionesPort` es solo lectura por
 * diseño). No hay `subirFactura` acá.
 *
 * El backend devuelve un documento por proveedor (potencia y energía pueden venir de
 * distribuidoras distintas en el mismo período): se agrupan acá para que el resto de la feature
 * siga viendo un período = una fila/barra.
 */
export async function listarFacturas(plantaId: string): Promise<FacturaPeriodoDTO[]> {
  const { data } = await httpClient.get<unknown>(
    `/api/v1/sge/plantas/${encodeURIComponent(plantaId)}/facturas-distribuidora`,
  )
  const documentos = parsearLista(
    FacturaDistribuidoraDocumentoSchema,
    data,
    'sge/plantas/facturas-distribuidora',
  )
  return agruparFacturasPorPeriodo(documentos)
}

export async function obtenerCostoEstimado(plantaId: string): Promise<CostoEstimadoDTO> {
  const { data } = await httpClient.get<unknown>(
    `/api/v1/sge/plantas/${encodeURIComponent(plantaId)}/costo-estimado`,
  )
  return CostoEstimadoSchema.parse(data)
}
