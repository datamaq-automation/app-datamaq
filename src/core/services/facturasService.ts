import { httpClient } from '@/core/http/client'
import { FacturaDistribuidoraSchema } from '@/core/schemas/facturas'
import { parsearLista } from '@/core/schemas/parseo'
import type { FacturaDistribuidoraDTO } from '@/core/types/facturas'

/**
 * Solo lectura: la carga de facturas es un flujo GitOps del lado de `datamaq-telemetry`
 * (script CLI que parsea el PDF y deja el YAML para revisión humana y commit), no un endpoint de
 * escritura — decisión ya tomada y confirmada (`RepositorioOrganizacionesPort` es solo lectura por
 * diseño). No hay `subirFactura` acá.
 */
export async function listarFacturas(plantaId: string): Promise<FacturaDistribuidoraDTO[]> {
  const { data } = await httpClient.get<unknown>(
    `/api/v1/sge/plantas/${encodeURIComponent(plantaId)}/facturas-distribuidora`,
  )
  return parsearLista(FacturaDistribuidoraSchema, data, 'sge/plantas/facturas-distribuidora')
}
