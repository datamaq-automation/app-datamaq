import { httpClient } from '@/core/http/client'
import { PlanSchema } from '@/core/schemas/plan'
import { CheckoutSuscripcionResponseSchema } from '@/core/schemas/suscripcion'
import { parsearLista, parsearSeguro } from '@/core/schemas/parseo'
import type { Plan } from '@/core/types/plan'
import type { CheckoutSuscripcionResponse } from '@/core/types/suscripcion'

export async function listarPlanesPublicos(): Promise<Plan[]> {
  const { data } = await httpClient.get<unknown>('/api/v1/planes', {
    params: { solo_publicos: true },
  })
  return parsearLista(PlanSchema, data, 'planes')
}

export async function iniciarCheckoutSuscripcion(
  planId: string,
): Promise<CheckoutSuscripcionResponse> {
  const { data } = await httpClient.post<unknown>('/api/v1/suscripciones/checkout', {
    plan_id: planId,
  })
  return parsearSeguro(CheckoutSuscripcionResponseSchema, data, 'suscripciones/checkout')
}
