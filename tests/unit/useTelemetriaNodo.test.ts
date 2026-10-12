import { defineComponent, h, ref, type Ref } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { listarResumenHistoricoNodo, obtenerResumenNodo } from '@/core/services/telemetry'
import type { NodoResumen, NodoResumenHistoricoItem } from '@/core/types/plantaUnifilar'
import { useTelemetriaNodo } from '@/features/telemetria/composables/useTelemetriaNodo'
import { FALLBACK_POLL_INTERVAL_MS } from '@/shared/config/constants'

vi.mock('@/core/services/telemetry', () => ({
  obtenerResumenNodo: vi.fn(),
  listarResumenHistoricoNodo: vi.fn(),
}))

const obtenerResumenMock = vi.mocked(obtenerResumenNodo)
const listarHistoricoMock = vi.mocked(listarResumenHistoricoNodo)

const resumenValido: NodoResumen = {
  planta_id: 'planta-1',
  nodo_id: 'node-total-planta',
  es_virtual: true,
  dispositivos_ids: ['dev-101', 'dev-102'],
  potencia_activa_total_w: 1739,
  potencia_reactiva_total_var: -13,
  potencia_aparente_total_va: 1739.05,
  factor_desplazamiento_total: 1.0,
  dispositivos_sin_dato: [],
}

const historicoValido: NodoResumenHistoricoItem[] = [
  {
    momento: '2026-09-06T21:05:00Z',
    potencia_activa_total_w: 1739,
    potencia_reactiva_total_var: -13,
    potencia_aparente_total_va: 1739.05,
    factor_desplazamiento_total: 1.0,
    dispositivos_sin_dato: [],
  },
]

function montarComposable(
  plantaId: Ref<string | null>,
  nodoId: Ref<string | null>,
  horas?: Ref<number>,
  hasta?: Ref<Date | null>,
) {
  let resultado: ReturnType<typeof useTelemetriaNodo>
  const TestComponent = defineComponent({
    setup() {
      resultado = useTelemetriaNodo(plantaId, nodoId, horas, hasta)
      return () => h('div')
    },
  })
  const wrapper = mount(TestComponent)
  return { wrapper, obtener: () => resultado }
}

describe('features/telemetria/composables/useTelemetriaNodo', () => {
  beforeEach(() => {
    obtenerResumenMock.mockReset()
    listarHistoricoMock.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('carga resumen e histórico al montar cuando plantaId y nodoId ya están definidos', async () => {
    obtenerResumenMock.mockResolvedValue(resumenValido)
    listarHistoricoMock.mockResolvedValue({
      items: historicoValido,
      datosDesde: null,
      potenciaReferenciaW: null,
    })

    const { wrapper, obtener } = montarComposable(ref('planta-1'), ref('node-total-planta'))
    await vi.waitFor(() => expect(obtener().cargando.value).toBe(false))

    expect(obtenerResumenMock).toHaveBeenCalledWith(
      'planta-1',
      'node-total-planta',
      30,
      expect.any(AbortSignal),
    )
    expect(listarHistoricoMock).toHaveBeenCalledWith(
      'planta-1',
      'node-total-planta',
      24,
      null,
      expect.any(AbortSignal),
    )
    expect(obtener().resumen.value).toEqual(resumenValido)
    expect(obtener().lecturas.value).toHaveLength(1)
    expect(obtener().lecturas.value[0]?.dispositivo_id).toBe('node-total-planta')
    wrapper.unmount()
  })

  it('no llama a los servicios si falta plantaId o nodoId', async () => {
    const { wrapper } = montarComposable(ref(null), ref(null))
    await vi.waitFor(() => expect(obtenerResumenMock).not.toHaveBeenCalled())

    expect(listarHistoricoMock).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('recarga cuando cambia el nodoId seleccionado', async () => {
    obtenerResumenMock.mockResolvedValue(resumenValido)
    listarHistoricoMock.mockResolvedValue({
      items: historicoValido,
      datosDesde: null,
      potenciaReferenciaW: null,
    })

    const nodoId = ref('node-total-planta')
    const { wrapper } = montarComposable(ref('planta-1'), nodoId)
    await vi.waitFor(() => expect(obtenerResumenMock).toHaveBeenCalledTimes(1))

    nodoId.value = 'node-trafo-1'
    await vi.waitFor(() => expect(obtenerResumenMock).toHaveBeenCalledTimes(2))

    expect(obtenerResumenMock).toHaveBeenLastCalledWith(
      'planta-1',
      'node-trafo-1',
      30,
      expect.any(AbortSignal),
    )
    wrapper.unmount()
  })

  it('captura el error y no rompe el estado', async () => {
    obtenerResumenMock.mockRejectedValue(new Error('nodo inexistente'))
    listarHistoricoMock.mockResolvedValue({
      items: [],
      datosDesde: null,
      potenciaReferenciaW: null,
    })

    const { wrapper, obtener } = montarComposable(ref('planta-1'), ref('node-x'))
    await vi.waitFor(() => expect(obtener().cargando.value).toBe(false))

    expect(obtener().error.value).toBe('nodo inexistente')
    expect(obtener().resumen.value).toBeNull()
    wrapper.unmount()
  })

  it('si falla el fetch de un nodo nuevo, no deja pegado el resumen del nodo anterior', async () => {
    obtenerResumenMock.mockResolvedValueOnce(resumenValido)
    listarHistoricoMock.mockResolvedValueOnce({
      items: historicoValido,
      datosDesde: null,
      potenciaReferenciaW: null,
    })

    const nodoId = ref('node-total-planta')
    const { wrapper, obtener } = montarComposable(ref('planta-1'), nodoId)
    await vi.waitFor(() => expect(obtener().resumen.value).toEqual(resumenValido))

    obtenerResumenMock.mockRejectedValueOnce(new Error('nodo de otra planta'))
    listarHistoricoMock.mockResolvedValueOnce({
      items: [],
      datosDesde: null,
      potenciaReferenciaW: null,
    })
    nodoId.value = 'node-otra-planta'

    await vi.waitFor(() => expect(obtener().error.value).toBe('nodo de otra planta'))
    expect(obtener().resumen.value).toBeNull()
    expect(obtener().lecturas.value).toEqual([])
    wrapper.unmount()
  })

  it('reintenta por polling cuando no hay WS en vivo para un nodo agregado', async () => {
    vi.useFakeTimers()
    obtenerResumenMock.mockResolvedValue(resumenValido)
    listarHistoricoMock.mockResolvedValue({
      items: historicoValido,
      datosDesde: null,
      potenciaReferenciaW: null,
    })

    const { wrapper } = montarComposable(ref('planta-1'), ref('node-total-planta'))
    await vi.advanceTimersByTimeAsync(0)
    expect(obtenerResumenMock).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(FALLBACK_POLL_INTERVAL_MS)
    expect(obtenerResumenMock).toHaveBeenCalledTimes(2)

    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(FALLBACK_POLL_INTERVAL_MS)
    expect(obtenerResumenMock).toHaveBeenCalledTimes(2)
  })

  it('al cambiar hasta recarga esa ventana y expone el datosDesde del backend', async () => {
    const datosDesde = new Date('2026-09-01T00:00:00Z')
    obtenerResumenMock.mockResolvedValue(resumenValido)
    listarHistoricoMock.mockResolvedValue({
      items: historicoValido,
      datosDesde,
      potenciaReferenciaW: null,
    })

    const hasta = ref<Date | null>(null)
    const { wrapper, obtener } = montarComposable(ref('planta-1'), ref('node-1'), ref(8), hasta)
    await vi.waitFor(() => expect(obtener().datosDesde.value).toEqual(datosDesde))

    const pasado = new Date('2026-09-10T08:00:00Z')
    hasta.value = pasado
    await vi.waitFor(() =>
      expect(listarHistoricoMock).toHaveBeenLastCalledWith(
        'planta-1',
        'node-1',
        8,
        pasado,
        expect.any(AbortSignal),
      ),
    )
    wrapper.unmount()
  })

  it('expone la potencia de referencia y la limpia sin nodo o ante un error (T7)', async () => {
    obtenerResumenMock.mockResolvedValue(resumenValido)
    listarHistoricoMock.mockResolvedValue({
      items: historicoValido,
      datosDesde: null,
      potenciaReferenciaW: 12000,
    })
    const nodoId = ref<string | null>('node-1')
    const { wrapper, obtener } = montarComposable(ref('planta-1'), nodoId)
    await vi.waitFor(() => expect(obtener().potenciaReferenciaW.value).toBe(12000))

    nodoId.value = null
    await vi.waitFor(() => expect(obtener().potenciaReferenciaW.value).toBeNull())

    nodoId.value = 'node-1'
    await vi.waitFor(() => expect(obtener().potenciaReferenciaW.value).toBe(12000))
    obtenerResumenMock.mockRejectedValueOnce(new Error('falla'))
    nodoId.value = 'node-2'
    await vi.waitFor(() => expect(obtener().error.value).toBe('falla'))
    expect(obtener().potenciaReferenciaW.value).toBeNull()
    wrapper.unmount()
  })

  it('en modo histórico el polling refresca solo el resumen, no la serie (D5)', async () => {
    vi.useFakeTimers()
    obtenerResumenMock.mockResolvedValue(resumenValido)
    listarHistoricoMock.mockResolvedValue({
      items: historicoValido,
      datosDesde: null,
      potenciaReferenciaW: null,
    })

    const hasta = ref<Date | null>(new Date('2026-09-10T08:00:00Z'))
    const { wrapper } = montarComposable(ref('planta-1'), ref('node-1'), ref(8), hasta)
    await vi.advanceTimersByTimeAsync(0)
    expect(listarHistoricoMock).toHaveBeenCalledTimes(1)
    expect(obtenerResumenMock).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(FALLBACK_POLL_INTERVAL_MS)
    expect(listarHistoricoMock).toHaveBeenCalledTimes(1)
    expect(obtenerResumenMock).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('una respuesta tardía de una ventana anterior no pisa la más nueva', async () => {
    obtenerResumenMock.mockResolvedValue(resumenValido)
    type Ventana = {
      items: NodoResumenHistoricoItem[]
      datosDesde: Date | null
      potenciaReferenciaW: number | null
    }
    let resolverVieja!: (v: Ventana) => void
    listarHistoricoMock
      .mockReturnValueOnce(
        new Promise<Ventana>((r) => {
          resolverVieja = r
        }),
      )
      .mockResolvedValueOnce({ items: [], datosDesde: null, potenciaReferenciaW: null })

    const hasta = ref<Date | null>(null)
    const { wrapper, obtener } = montarComposable(ref('planta-1'), ref('node-1'), ref(8), hasta)
    hasta.value = new Date('2026-09-10T08:00:00Z')
    await vi.waitFor(() => expect(listarHistoricoMock).toHaveBeenCalledTimes(2))
    await vi.waitFor(() => expect(obtener().cargando.value).toBe(false))

    resolverVieja({ items: historicoValido, datosDesde: null, potenciaReferenciaW: null })
    await new Promise((r) => setTimeout(r, 0))
    expect(obtener().lecturas.value).toEqual([])
    wrapper.unmount()
  })

  it('dispara exactamente 1 llamada por endpoint al inicializar con todas las dependencias reactivas', async () => {
    obtenerResumenMock.mockResolvedValue(resumenValido)
    listarHistoricoMock.mockResolvedValue({
      items: historicoValido,
      datosDesde: null,
      potenciaReferenciaW: null,
    })

    const plantaId = ref('planta-1')
    const nodoId = ref('node-total-planta')
    const horas = ref(8)
    const hasta = ref<Date | null>(new Date('2026-09-10T08:00:00Z'))

    const { wrapper, obtener } = montarComposable(plantaId, nodoId, horas, hasta)
    await vi.waitFor(() => expect(obtener().cargando.value).toBe(false))

    expect(obtenerResumenMock).toHaveBeenCalledTimes(1)
    expect(listarHistoricoMock).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('cancela la solicitud previa vía AbortController al mutar nodoId', async () => {
    let signalPrimerLlamada: AbortSignal | undefined
    obtenerResumenMock.mockImplementation((_planta, _nodo, _dias, signal) => {
      if (!signalPrimerLlamada) {
        signalPrimerLlamada = signal
      }
      return new Promise((resolve) => setTimeout(() => resolve(resumenValido), 100))
    })
    listarHistoricoMock.mockImplementation(() => {
      return new Promise((resolve) =>
        setTimeout(
          () => resolve({ items: historicoValido, datosDesde: null, potenciaReferenciaW: null }),
          100,
        ),
      )
    })

    const nodoId = ref('node-1')
    const { wrapper, obtener } = montarComposable(ref('planta-1'), nodoId)

    await vi.waitFor(() => expect(obtener().cargando.value).toBe(true))
    expect(signalPrimerLlamada).toBeDefined()
    expect(signalPrimerLlamada?.aborted).toBe(false)

    nodoId.value = 'node-2'

    await vi.waitFor(() => expect(signalPrimerLlamada?.aborted).toBe(true))
    wrapper.unmount()
  })

  it('preserva el estado sin errores en pantalla ante cancelaciones por navegación o cambio de nodo', async () => {
    obtenerResumenMock.mockResolvedValueOnce(resumenValido)
    listarHistoricoMock.mockResolvedValueOnce({
      items: historicoValido,
      datosDesde: null,
      potenciaReferenciaW: null,
    })

    const nodoId = ref('node-total-planta')
    const { wrapper, obtener } = montarComposable(ref('planta-1'), nodoId)
    await vi.waitFor(() => expect(obtener().cargando.value).toBe(false))
    expect(obtener().resumen.value).toEqual(resumenValido)
    expect(obtener().error.value).toBeNull()

    const abortError = new Error('The operation was aborted')
    abortError.name = 'AbortError'
    obtenerResumenMock.mockRejectedValueOnce(abortError)
    listarHistoricoMock.mockResolvedValueOnce({
      items: [],
      datosDesde: null,
      potenciaReferenciaW: null,
    })

    nodoId.value = 'node-cancelado'
    await new Promise((r) => setTimeout(r, 20))

    expect(obtener().error.value).toBeNull()
    expect(obtener().resumen.value).toEqual(resumenValido)
    wrapper.unmount()
  })

  it('aborta la solicitud en vuelo al desmontar el componente (onUnmounted)', async () => {
    let signalActivo: AbortSignal | undefined
    obtenerResumenMock.mockImplementation((_p, _n, _d, signal) => {
      signalActivo = signal
      return new Promise((resolve) => setTimeout(() => resolve(resumenValido), 200))
    })
    listarHistoricoMock.mockReturnValue(new Promise(() => {}))

    const { wrapper } = montarComposable(ref('planta-1'), ref('node-1'))
    await vi.waitFor(() => expect(signalActivo).toBeDefined())
    expect(signalActivo?.aborted).toBe(false)

    wrapper.unmount()
    expect(signalActivo?.aborted).toBe(true)
  })
})
