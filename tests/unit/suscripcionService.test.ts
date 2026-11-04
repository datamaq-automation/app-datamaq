import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

import { httpClient } from '@/core/http/client'
import {
  iniciarCheckoutSuscripcion,
  listarPlanesPublicos,
} from '@/core/services/suscripcionService'
import { planValido } from '../fixtures'

describe('core/services/suscripcionService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('listarPlanesPublicos tolera precio_mensual_ars como string decimal y lo parsea a number (#100)', async () => {
    const rawPlanes = [
      {
        ...planValido,
        id: 'plan-pro',
        nombre: 'Plan Pro',
        precio_mensual_ars: '25000.00',
      },
    ]

    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: rawPlanes })

    const planes = await listarPlanesPublicos()
    expect(httpClient.get).toHaveBeenCalledWith('/api/v1/planes', {
      params: { solo_publicos: true },
    })
    expect(planes).toHaveLength(1)
    expect(planes[0]?.precio_mensual_ars).toBe(25000)
  })

  it('iniciarCheckoutSuscripcion valida la respuesta de checkout', async () => {
    const mockCheckout = {
      preapproval_id: 'preapp-123',
      init_point: 'https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_plan_id=123',
    }
    vi.mocked(httpClient.post).mockResolvedValueOnce({ data: mockCheckout })

    const res = await iniciarCheckoutSuscripcion('plan-pro')
    expect(httpClient.post).toHaveBeenCalledWith('/api/v1/suscripciones/checkout', {
      plan_id: 'plan-pro',
    })
    expect(res).toEqual(mockCheckout)
  })
})
