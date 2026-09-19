import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryMock, replaceMock } = vi.hoisted(() => ({
  queryMock: {} as Record<string, string | string[]>,
  replaceMock: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: queryMock }),
  useRouter: () => ({ replace: replaceMock }),
}))

import { useSeleccionTelemetria } from '@/features/telemetria/composables/useSeleccionTelemetria'

describe('useSeleccionTelemetria', () => {
  beforeEach(() => {
    for (const clave of Object.keys(queryMock)) delete queryMock[clave]
    replaceMock.mockReset()
  })

  it('lee dispositivoSeleccionadoId y nodoSeleccionadoId desde el query', () => {
    queryMock.dispositivo = 'dev-1'
    const { dispositivoSeleccionadoId, nodoSeleccionadoId } = useSeleccionTelemetria()

    expect(dispositivoSeleccionadoId.value).toBe('dev-1')
    expect(nodoSeleccionadoId.value).toBeNull()
  })

  it('seleccionarDispositivo escribe ?dispositivo= y limpia ?nodo=', () => {
    queryMock.nodo = 'nodo-1'
    const { seleccionarDispositivo } = useSeleccionTelemetria()

    seleccionarDispositivo('dev-2')

    expect(replaceMock).toHaveBeenCalledWith({ query: { dispositivo: 'dev-2' } })
  })

  it('seleccionarNodo escribe ?nodo= y limpia ?dispositivo=', () => {
    queryMock.dispositivo = 'dev-1'
    const { seleccionarNodo } = useSeleccionTelemetria()

    seleccionarNodo('nodo-2')

    expect(replaceMock).toHaveBeenCalledWith({ query: { nodo: 'nodo-2' } })
  })

  it('si ambos coexisten en la URL, nodo gana y se normaliza sacando dispositivo', () => {
    queryMock.dispositivo = 'dev-1'
    queryMock.nodo = 'nodo-1'

    useSeleccionTelemetria()

    expect(replaceMock).toHaveBeenCalledWith({ query: { nodo: 'nodo-1' } })
  })

  it('sin query params, ambos ids son null y no normaliza', () => {
    const { dispositivoSeleccionadoId, nodoSeleccionadoId } = useSeleccionTelemetria()

    expect(dispositivoSeleccionadoId.value).toBeNull()
    expect(nodoSeleccionadoId.value).toBeNull()
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('normaliza ?dispositivos= plural a ?dispositivo= singular', () => {
    queryMock.dispositivos = 'dev-legacy'
    const { dispositivoSeleccionadoId } = useSeleccionTelemetria()

    expect(dispositivoSeleccionadoId.value).toBe('dev-legacy')
    expect(replaceMock).toHaveBeenCalledWith({ query: { dispositivo: 'dev-legacy' } })
  })

  it('si coexisten dispositivo y dispositivos, dispositivo manda y limpia dispositivos', () => {
    queryMock.dispositivo = 'dev-real'
    queryMock.dispositivos = 'dev-legacy'
    const { dispositivoSeleccionadoId } = useSeleccionTelemetria()

    expect(dispositivoSeleccionadoId.value).toBe('dev-real')
    expect(replaceMock).toHaveBeenCalledWith({ query: { dispositivo: 'dev-real' } })
  })

  it('si coexisten nodo y dispositivos, nodo gana y limpia dispositivos', () => {
    queryMock.nodo = 'nodo-1'
    queryMock.dispositivos = 'dev-legacy'
    const { nodoSeleccionadoId } = useSeleccionTelemetria()

    expect(nodoSeleccionadoId.value).toBe('nodo-1')
    expect(replaceMock).toHaveBeenCalledWith({ query: { nodo: 'nodo-1' } })
  })
})
