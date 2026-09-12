import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useFallbackPolling } from '@/features/telemetria/composables/useFallbackPolling'
import { FALLBACK_POLL_INTERVAL_MS } from '@/shared/config/constants'

describe('features/telemetria/composables/useFallbackPolling', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('inicia fallback polling con intervalo por defecto y dispara el callback si está desconectado y con dispositivo', () => {
    const conectado = false
    const tieneDispositivo = true
    const pollMock = vi.fn().mockResolvedValue(undefined)

    const { iniciarFallbackPolling, detenerFallbackPolling } = useFallbackPolling(
      () => conectado,
      () => tieneDispositivo,
      pollMock,
    )

    iniciarFallbackPolling()

    // Avanzamos el temporizador menos del intervalo
    vi.advanceTimersByTime(FALLBACK_POLL_INTERVAL_MS - 1)
    expect(pollMock).not.toHaveBeenCalled()

    // Llega al intervalo exacto
    vi.advanceTimersByTime(1)
    expect(pollMock).toHaveBeenCalledTimes(1)

    // Segundo intervalo
    vi.advanceTimersByTime(FALLBACK_POLL_INTERVAL_MS)
    expect(pollMock).toHaveBeenCalledTimes(2)

    detenerFallbackPolling()
  })

  it('permite definir un intervaloMs personalizado', () => {
    const intervaloCustom = 5000
    const pollMock = vi.fn()

    const { iniciarFallbackPolling, detenerFallbackPolling } = useFallbackPolling(
      () => false,
      () => true,
      pollMock,
      intervaloCustom,
    )

    iniciarFallbackPolling()

    vi.advanceTimersByTime(intervaloCustom)
    expect(pollMock).toHaveBeenCalledTimes(1)

    detenerFallbackPolling()
  })

  it('retorna inmediatamente si iniciarFallbackPolling es invocado dos veces (rama if timer ya activo)', () => {
    const pollMock = vi.fn()
    const { iniciarFallbackPolling, detenerFallbackPolling } = useFallbackPolling(
      () => false,
      () => true,
      pollMock,
      1000,
    )

    iniciarFallbackPolling()
    // Segunda llamada no debe duplicar el timer
    iniciarFallbackPolling()

    vi.advanceTimersByTime(1000)
    // Debe haber disparado solo 1 vez, no 2 veces
    expect(pollMock).toHaveBeenCalledTimes(1)

    detenerFallbackPolling()
  })

  it('no dispara poll cuando el socket está conectado (estaConectado = true)', () => {
    const pollMock = vi.fn()
    const { iniciarFallbackPolling, detenerFallbackPolling } = useFallbackPolling(
      () => true,
      () => true,
      pollMock,
      1000,
    )

    iniciarFallbackPolling()
    vi.advanceTimersByTime(3000)

    expect(pollMock).not.toHaveBeenCalled()
    detenerFallbackPolling()
  })

  it('no dispara poll cuando no hay dispositivo seleccionado (tieneDispositivoSeleccionado = false)', () => {
    const pollMock = vi.fn()
    const { iniciarFallbackPolling, detenerFallbackPolling } = useFallbackPolling(
      () => false,
      () => false,
      pollMock,
      1000,
    )

    iniciarFallbackPolling()
    vi.advanceTimersByTime(3000)

    expect(pollMock).not.toHaveBeenCalled()
    detenerFallbackPolling()
  })

  it('detiene el timer con detenerFallbackPolling y no vuelve a disparar', () => {
    const pollMock = vi.fn()
    const { iniciarFallbackPolling, detenerFallbackPolling } = useFallbackPolling(
      () => false,
      () => true,
      pollMock,
      1000,
    )

    iniciarFallbackPolling()
    vi.advanceTimersByTime(1000)
    expect(pollMock).toHaveBeenCalledTimes(1)

    detenerFallbackPolling()
    vi.advanceTimersByTime(3000)
    expect(pollMock).toHaveBeenCalledTimes(1)
  })

  it('detenerFallbackPolling es idempotente cuando no hay timer activo (rama if fallbackPollingTimer false)', () => {
    const pollMock = vi.fn()
    const { detenerFallbackPolling } = useFallbackPolling(
      () => false,
      () => true,
      pollMock,
      1000,
    )

    // Detener sin haber iniciado previamente no produce errores
    expect(() => detenerFallbackPolling()).not.toThrow()
  })
})
