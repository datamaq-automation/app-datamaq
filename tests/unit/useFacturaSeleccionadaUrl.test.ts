import { beforeEach, describe, expect, it, vi } from 'vitest'

const { query, pushMock, replaceMock } = vi.hoisted(() => ({
  query: {} as Record<string, string>,
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
}))

vi.mock('vue-router', async () => {
  const { reactive: reactivo } = await import('vue')
  const queryReactiva = reactivo(query)
  return {
    useRoute: () => ({ query: queryReactiva }),
    useRouter: () => ({ push: pushMock, replace: replaceMock }),
  }
})

import { useRoute } from 'vue-router'

import { useFacturaSeleccionadaUrl } from '@/features/facturas/composables/useFacturaSeleccionadaUrl'

function fijarQuery(nueva: Record<string, string>): void {
  const q = useRoute().query as Record<string, string>
  for (const clave of Object.keys(q)) delete q[clave]
  Object.assign(q, nueva)
}

describe('features/facturas/composables/useFacturaSeleccionadaUrl', () => {
  beforeEach(() => {
    fijarQuery({})
    pushMock.mockReset()
    replaceMock.mockReset()
  })

  it('lee factura de la URL solo si es un período válido (T4)', () => {
    fijarQuery({ factura: '2024-09' })
    const { seleccionado } = useFacturaSeleccionadaUrl()
    expect(seleccionado.value).toBe('2024-09')
    fijarQuery({ factura: 'abc' })
    expect(seleccionado.value).toBeNull()
  })

  it('seleccionar usa push, mover y cerrar usan replace, y se conserva el resto (T5)', () => {
    fijarQuery({ otra: 'x' })
    const { seleccionar, mover, cerrar } = useFacturaSeleccionadaUrl()

    seleccionar('2024-09')
    expect(pushMock).toHaveBeenCalledWith({ query: { otra: 'x', factura: '2024-09' } })

    fijarQuery({ otra: 'x', factura: '2024-09' })
    mover('2024-10')
    expect(replaceMock).toHaveBeenLastCalledWith({ query: { otra: 'x', factura: '2024-10' } })

    cerrar()
    expect(replaceMock).toHaveBeenLastCalledWith({ query: { otra: 'x' } })
  })
})
