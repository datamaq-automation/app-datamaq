import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { query, replaceMock } = vi.hoisted(() => ({
  query: {} as Record<string, string | string[]>,
  replaceMock: vi.fn(),
}))

vi.mock('vue-router', async () => {
  const { reactive: reactivo } = await import('vue')
  const queryReactiva = reactivo(query)
  return {
    useRoute: () => ({ query: queryReactiva }),
    useRouter: () => ({
      replace: (to: { query: Record<string, string> }) => {
        replaceMock(to)
        for (const clave of Object.keys(queryReactiva)) delete queryReactiva[clave]
        Object.assign(queryReactiva, to.query)
      },
    }),
  }
})

import { useRoute } from 'vue-router'

import { useVentanaTemporalUrl } from '@/features/telemetria/composables/useVentanaTemporalUrl'

function queryActual(): Record<string, string | string[]> {
  return useRoute().query as Record<string, string | string[]>
}

describe('features/telemetria/composables/useVentanaTemporalUrl', () => {
  beforeEach(() => {
    const q = queryActual()
    for (const clave of Object.keys(q)) delete q[clave]
    replaceMock.mockReset()
  })

  it('inicializa desde la URL y normaliza una URL inválida conservando el resto (T5)', () => {
    Object.assign(queryActual(), {
      dispositivo: 'd1',
      periodo: '8h',
      conta: '2026-09-20T14:00:00Z',
    })
    const valida = useVentanaTemporalUrl({ alCambiarDesdeUrl: vi.fn() })
    expect(valida.rangoPotencia.value).toBe(8)
    expect(valida.hastaPotencia.value).toEqual(new Date('2026-09-20T14:00:00Z'))
    expect(replaceMock).not.toHaveBeenCalled()

    Object.assign(queryActual(), { periodo: '3h', conta: 'abc' })
    const invalida = useVentanaTemporalUrl({ alCambiarDesdeUrl: vi.fn() })
    expect(invalida.rangoPotencia.value).toBe(24)
    expect(replaceMock).toHaveBeenCalledWith({ query: { dispositivo: 'd1' } })
  })

  it('escribe los cambios de las refs en la URL y conserva el resto (T6)', async () => {
    Object.assign(queryActual(), { nodo: 'n1' })
    const { rangoPotencia, hastaPotencia } = useVentanaTemporalUrl({ alCambiarDesdeUrl: vi.fn() })

    rangoPotencia.value = 168
    hastaPotencia.value = new Date('2026-09-20T14:00:00Z')
    await nextTick()
    expect(queryActual()).toEqual({ nodo: 'n1', periodo: '7d', conta: '2026-09-20T14:00:00Z' })

    rangoPotencia.value = 24
    hastaPotencia.value = null
    await nextTick()
    expect(queryActual()).toEqual({ nodo: 'n1' })
  })

  it('un cambio externo de la URL actualiza las refs y avisa; uno propio no (T7)', async () => {
    const alCambiarDesdeUrl = vi.fn()
    const { rangoPotencia, hastaPotencia } = useVentanaTemporalUrl({ alCambiarDesdeUrl })

    rangoPotencia.value = 8
    await nextTick()
    await nextTick()
    expect(alCambiarDesdeUrl).not.toHaveBeenCalled()

    Object.assign(queryActual(), { periodo: '1h', conta: '2026-09-20T14:00:00Z' })
    await nextTick()
    expect(rangoPotencia.value).toBe(1)
    expect(hastaPotencia.value).toEqual(new Date('2026-09-20T14:00:00Z'))
    await nextTick()
    expect(alCambiarDesdeUrl).toHaveBeenCalledTimes(1)
  })
})
