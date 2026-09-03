/**
 * Normalización y comparación de identificadores de medidores (UUID, MAC address).
 */

/**
 * Normaliza un identificador de dispositivo eliminando separadores comunes y pasando a minúsculas.
 */
export function normalizarIdentificador(id: string | null | undefined): string {
  if (!id) return ''
  return id.replace(/[:-]/g, '').toLowerCase()
}

/**
 * Evalúa si el identificador proveniente de un mensaje de telemetría (MQTT topic o payload)
 * corresponde al dispositivo actualmente seleccionado en la interfaz.
 */
export function coincideDispositivo(
  seleccionado: { id: string; device_uid?: string | null } | null,
  deviceIdMensaje: string,
): boolean {
  if (!seleccionado) return true
  if (seleccionado.id === deviceIdMensaje) return true
  if (seleccionado.device_uid === deviceIdMensaje) return true

  const idNorm = normalizarIdentificador(deviceIdMensaje)
  if (idNorm && normalizarIdentificador(seleccionado.id) === idNorm) return true
  if (idNorm && normalizarIdentificador(seleccionado.device_uid) === idNorm) return true

  return false
}
