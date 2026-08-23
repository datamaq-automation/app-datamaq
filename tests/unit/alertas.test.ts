import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { listarAlertas, resolverAlerta } from '@/core/services/telemetry'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { alertaValida } from '../fixtures'

vi.mock('@/core/services/telemetry', () => ({
  listarAlertas: vi.fn(),
  resolverAlerta: vi.fn(),
}))

const listarMock = vi.mocked(listarAlertas)
const resolverMock = vi.mocked(resolverAlerta)

describe('features/telemetria/stores/alertas', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    listarMock.mockReset()
    resolverMock.mockReset()
  })

  it('carga alertas con filtros', async () => {
    listarMock.mockResolvedValue([alertaValida])
    const store = useAlertasStore()
    await store.cargar('dev-1', true)
    expect(store.items).toEqual([alertaValida])
    expect(listarMock).toHaveBeenCalledWith({ deviceId: 'dev-1', soloAbiertas: true })
  })

  it('resuelve alerta reemplazando en la lista', async () => {
    const store = useAlertasStore()
    store.items = [alertaValida]
    resolverMock.mockResolvedValue({ ...alertaValida, esta_resuelta: true })
    await store.resolver(1)
    expect(store.items[0]?.esta_resuelta).toBe(true)
    expect(resolverMock).toHaveBeenCalledWith(1)
  })

  it('captura error al cargar', async () => {
    listarMock.mockRejectedValue(new Error('fallo'))
    const store = useAlertasStore()
    await store.cargar()
    expect(store.error).toBe('fallo')
  })

  it('mantiene alertas con id distinto al resolver', async () => {
    const store = useAlertasStore()
    store.items = [alertaValida]
    resolverMock.mockResolvedValue({ ...alertaValida, id: 2, esta_resuelta: true })
    await store.resolver(2)
    expect(store.items[0]?.esta_resuelta).toBe(false)
  })

  it('aplica alerta en vivo agregando nueva o actualizando existente', () => {
    const store = useAlertasStore()
    const a1 = { ...alertaValida, id: 1, mensaje: 'Original' }
    store.aplicarAlertaEnVivo(a1)
    expect(store.items).toEqual([a1])

    const a1Actualizada = { ...alertaValida, id: 1, mensaje: 'Actualizada', esta_resuelta: true }
    store.aplicarAlertaEnVivo(a1Actualizada)
    expect(store.items).toEqual([a1Actualizada])

    const a2 = { ...alertaValida, id: 2, mensaje: 'Nueva alerta' }
    store.aplicarAlertaEnVivo(a2)
    expect(store.items).toEqual([a2, a1Actualizada])
  })

  it('resuelve alerta enviando observaciones opcionales', async () => {
    const store = useAlertasStore()
    store.items = [alertaValida]
    resolverMock.mockResolvedValue({
      ...alertaValida,
      esta_resuelta: true,
      observaciones: 'Resuelto OK',
    })
    await store.resolver(1, 'Resuelto OK')
    expect(store.items[0]?.esta_resuelta).toBe(true)
    expect(store.items[0]?.observaciones).toBe('Resuelto OK')
    expect(resolverMock).toHaveBeenCalledWith(1, 'Resuelto OK')
  })
})
