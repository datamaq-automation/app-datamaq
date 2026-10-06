import { httpClient } from '@/core/http/client'
import { ListaMaquinasInferidaSchema, type MaquinaInferida } from '@/shared/schemas/maquina'

export async function fetchMaquinasInferidas(dispositivoId: string): Promise<MaquinaInferida[]> {
  try {
    const response = await httpClient.get<unknown>(
      `/api/v1/dispositivos/${dispositivoId}/maquinas/inferidas`,
    )

    const data = ListaMaquinasInferidaSchema.parse(response)
    return data.maquinas_inferidas
  } catch (error) {
    console.error('Error fetching inferred machines:', error)
    return []
  }
}

export async function enviarFeedbackMaquinaInferida(
  dispositivoId: string,
  maquinaId: string,
  feedback: 'aceptar' | 'rechazar' | 'revisar_despues',
): Promise<void> {
  await httpClient.post(
    `/api/v1/dispositivos/${dispositivoId}/maquinas/inferidas/${maquinaId}/feedback`,
    {
      feedback,
      timestamp: new Date().toISOString(),
    },
  )
}
