import { httpClient } from '@/core/http/client'
import {
  ResultadoSecSchema,
  type CalcularSecPayload,
  type ResultadoSec,
} from '@/core/types/produccion'

export async function calcularSecHibrido(
  payload: CalcularSecPayload,
): Promise<ResultadoSec | null> {
  try {
    const respuesta = await httpClient.post('/api/v1/produccion/enpi/calcular-sec', payload)
    const validado = ResultadoSecSchema.safeParse(respuesta.data)
    if (validado.success) {
      return validado.data
    }
  } catch (_error) {
    // Retorna null ante error para degradación elegante
  }
  return null
}
