import { beforeEach, describe, expect, it, vi } from 'vitest'

import { httpClient } from '@/core/http/client'
import { listarMaquinas } from '@/core/services/maquinasService'
import { maquinaValida } from '../fixtures'

vi.mock('@/core/http/client', () => ({ httpClient: { get: vi.fn() } }))

describe('listarMaquinas', () => {
  beforeEach(() => vi.clearAllMocks())

  it('una lista vacía del backend es una lista vacía', async () => {
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: [] })
    await expect(listarMaquinas()).resolves.toEqual([])
  })

  it('si alguna máquina no se entiende, devuelve las demás', async () => {
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: [{ id: 7 }, maquinaValida] })
    await expect(listarMaquinas()).resolves.toEqual([maquinaValida])
  })

  it('si no se entiende ninguna, falla en vez de decir que no hay máquinas', async () => {
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: [{ id: 7 }] })
    await expect(listarMaquinas()).rejects.toThrow('Respuesta inesperada del backend (maquinas)')
  })
})
