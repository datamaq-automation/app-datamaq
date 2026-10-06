import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { rutaMock, replaceMock, pushMock } = vi.hoisted(() => ({
  rutaMock: {
    name: 'dashboard-dispositivo' as string,
    params: {} as Record<string, string>,
    query: {} as Record<string, string>,
  },
  replaceMock: vi.fn(),
  pushMock: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => rutaMock,
  useRouter: () => ({ replace: replaceMock, push: pushMock }),
}))

import { useSeleccionTelemetria } from '@/features/telemetria/composables/useSeleccionTelemetria'
import {
  DELAY_AVISO_REDIRECCION_MS,
  useAvisoRedireccion,
} from '@/shared/composables/useAvisoRedireccion'

describe('useSeleccionTelemetria', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    rutaMock.name = 'dashboard-dispositivo'
    rutaMock.params = { plantaId: 'p1', dispositivoId: 'dev-1' }
    rutaMock.query = {}
    replaceMock.mockReset()
    pushMock.mockReset()
  })

  it('lee planta, dispositivo y nodo desde los parámetros de ruta (T5)', () => {
    const { plantaId, dispositivoSeleccionadoId, nodoSeleccionadoId } = useSeleccionTelemetria()

    expect(plantaId.value).toBe('p1')
    expect(dispositivoSeleccionadoId.value).toBe('dev-1')
    expect(nodoSeleccionadoId.value).toBeNull()
  })

  it('en la ruta de nodo, el nodo está y el dispositivo no', () => {
    rutaMock.name = 'dashboard-nodo'
    rutaMock.params = { plantaId: 'p1', nodoId: 'n1' }
    const { dispositivoSeleccionadoId, nodoSeleccionadoId } = useSeleccionTelemetria()

    expect(dispositivoSeleccionadoId.value).toBeNull()
    expect(nodoSeleccionadoId.value).toBe('n1')
  })

  it('seleccionarNodo navega con push a dashboard-nodo, misma planta y query de vista (T5, D1)', () => {
    rutaMock.query = { periodo: '8h', conta: '2026-09-20T14:00:00Z' }
    const { seleccionarNodo } = useSeleccionTelemetria()

    seleccionarNodo('n2')

    expect(pushMock).toHaveBeenCalledWith({
      name: 'dashboard-nodo',
      params: { plantaId: 'p1', nodoId: 'n2' },
      query: { periodo: '8h', conta: '2026-09-20T14:00:00Z' },
    })
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('seleccionarDispositivo navega con push a dashboard-dispositivo (D1)', () => {
    rutaMock.name = 'dashboard-nodo'
    rutaMock.params = { plantaId: 'p1', nodoId: 'n1' }
    const { seleccionarDispositivo } = useSeleccionTelemetria()

    seleccionarDispositivo('dev-2')

    expect(pushMock).toHaveBeenCalledWith({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'p1', dispositivoId: 'dev-2' },
      query: {},
    })
  })

  it('con { reemplazar: true } usa replace (default o canonicalización)', () => {
    rutaMock.name = 'planta'
    rutaMock.params = { plantaId: 'p1' }
    const { seleccionarDispositivo } = useSeleccionTelemetria()

    seleccionarDispositivo('dev-1', { reemplazar: true })

    expect(replaceMock).toHaveBeenCalledWith({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'p1', dispositivoId: 'dev-1' },
      query: {},
    })
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('en Cargas, seleccionarDispositivo se queda en Cargas (T6)', () => {
    rutaMock.name = 'cargas-dispositivo-analisis'
    const { seleccionarDispositivo } = useSeleccionTelemetria()

    seleccionarDispositivo('dev-2')

    expect(pushMock).toHaveBeenCalledWith({
      name: 'cargas-dispositivo-analisis',
      params: { plantaId: 'p1', dispositivoId: 'dev-2' },
      query: {},
    })
  })

  it('volver a elegir lo que ya está en la URL no navega', () => {
    const { seleccionarDispositivo } = useSeleccionTelemetria()

    seleccionarDispositivo('dev-1')

    expect(pushMock).not.toHaveBeenCalled()
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('sin planta en la ruta no navega', () => {
    rutaMock.params = {}
    const { seleccionarDispositivo, seleccionarNodo } = useSeleccionTelemetria()

    seleccionarDispositivo('dev-2')
    seleccionarNodo('n1')

    expect(pushMock).not.toHaveBeenCalled()
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('irAPlantaActiva avisa y, tras el delay, reemplaza por la entrada del Dashboard conservando la query de vista (CU-6)', () => {
    vi.useFakeTimers()
    rutaMock.query = { periodo: '8h' }
    const { irAPlantaActiva } = useSeleccionTelemetria()
    const { mensaje } = useAvisoRedireccion()

    irAPlantaActiva()

    expect(mensaje.value).toBe('Esta planta no está disponible, te llevamos a tu planta activa')
    expect(replaceMock).not.toHaveBeenCalled()

    vi.advanceTimersByTime(DELAY_AVISO_REDIRECCION_MS)

    expect(replaceMock).toHaveBeenCalledWith({ name: 'dashboard', query: { periodo: '8h' } })
    expect(mensaje.value).toBeNull()
    vi.useRealTimers()
  })

  it('irAPlantaActiva desde Cargas va a la entrada de Cargas (CU-6)', () => {
    vi.useFakeTimers()
    rutaMock.name = 'cargas-planta-analisis'
    const { irAPlantaActiva } = useSeleccionTelemetria()

    irAPlantaActiva()
    vi.advanceTimersByTime(DELAY_AVISO_REDIRECCION_MS)

    expect(replaceMock).toHaveBeenCalledWith({ name: 'cargas-entrada-legacy', query: {} })
    vi.useRealTimers()
  })
})
