import { FALLBACK_POLL_INTERVAL_MS } from '@/shared/config/constants'

/**
 * Composable que gestiona el timer defensivo de recarga HTTP periódica
 * cuando la conexión por WebSocket se encuentra caída o desconectada.
 */
export function useFallbackPolling(
  estaConectado: () => boolean,
  tieneDispositivoSeleccionado: () => boolean,
  alDispararPoll: () => Promise<void> | void,
  intervaloMs: number = FALLBACK_POLL_INTERVAL_MS,
) {
  let fallbackPollingTimer: ReturnType<typeof setInterval> | null = null

  function iniciarFallbackPolling(): void {
    if (fallbackPollingTimer) return
    fallbackPollingTimer = setInterval(() => {
      if (!estaConectado() && tieneDispositivoSeleccionado()) {
        void alDispararPoll()
      }
    }, intervaloMs)
  }

  function detenerFallbackPolling(): void {
    if (fallbackPollingTimer) {
      clearInterval(fallbackPollingTimer)
      fallbackPollingTimer = null
    }
  }

  return {
    iniciarFallbackPolling,
    detenerFallbackPolling,
  }
}
