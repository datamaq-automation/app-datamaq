import { defineStore } from 'pinia'
import { markRaw, shallowRef } from 'vue'
import {
  TelemetryRingBuffer,
  type LecturaScadaPunto,
} from '@/features/telemetria/dominio/TelemetryRingBuffer'

export const useScadaStore = defineStore('scada', () => {
  // Buffer desacoplado envuelto en markRaw para evitar proxies de reactividad profunda
  const ringBuffer = markRaw(new TelemetryRingBuffer(3600))

  // Versión de pulso ligera para notificar a observadores que hay nuevo dato disponible
  const ultimoPulseTimestamp = shallowRef<number>(0)

  function registrarLectura(punto: LecturaScadaPunto): void {
    ringBuffer.push(punto)
    ultimoPulseTimestamp.value = punto.timestamp
  }

  function obtenerBuffer(): TelemetryRingBuffer {
    return ringBuffer
  }

  function limpiarBuffer(): void {
    ringBuffer.clear()
    ultimoPulseTimestamp.value = 0
  }

  return {
    ultimoPulseTimestamp,
    registrarLectura,
    obtenerBuffer,
    limpiarBuffer,
  }
})
