import { onBeforeUnmount, onMounted } from 'vue'

export const INTERVALO_CONSULTA_MS = 30_000

/** Llama a `consultar` cada 30 s y al volver a la pestaña; con la pestaña oculta no consulta. */
export function useConsultaPeriodica(consultar: () => void): void {
  let temporizador: ReturnType<typeof setInterval> | undefined
  const siVisible = () => {
    if (document.visibilityState === 'visible') consultar()
  }
  onMounted(() => {
    temporizador = setInterval(siVisible, INTERVALO_CONSULTA_MS)
    document.addEventListener('visibilitychange', siVisible)
  })
  onBeforeUnmount(() => {
    clearInterval(temporizador)
    document.removeEventListener('visibilitychange', siVisible)
  })
}
