import { httpClient } from '@/core/http/client'
import { NodoCriteriosSchema, type NodoCriterios } from '@/shared/schemas/nodo'

export async function fetchNodoConCriterios(nodoId: string): Promise<NodoCriterios | null> {
  try {
    const response = await httpClient.get<unknown>(`/api/v1/nodos/${nodoId}`)

    const data = NodoCriteriosSchema.parse(response)
    return data
  } catch (error) {
    console.error(`Error fetching criterios for nodo ${nodoId}:`, error)
    return null
  }
}
