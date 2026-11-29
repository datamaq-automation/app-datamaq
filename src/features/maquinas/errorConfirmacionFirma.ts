/**
 * Mensaje en español para un error de la confirmación de una firma inferida (#208).
 *
 * Los códigos vienen del contrato de datamaq-telemetry (`POST /api/v1/cargas/{id}/firma/confirmar`):
 * 403 sin rol de escritura, 404 carga ajena o inexistente, 409 sin firma inferida, 422 ajuste
 * inválido. Cualquier otro error se muestra con su mensaje o uno genérico.
 */
export function mensajeErrorConfirmacionFirma(error: unknown): string {
  const status = (error as { status?: number } | null)?.status

  if (status === 403) {
    return 'No tenés permiso para confirmar firmas. Pedile a un operador o a un superadmin que lo haga.'
  }
  if (status === 404) {
    return 'La carga ya no existe o no pertenece a tu organización. Recargá la lista.'
  }
  if (status === 409) {
    return 'Esta firma no se puede confirmar: no es una firma inferida (fue medida o cargada a mano) o no tiene firma. Recargá la lista.'
  }
  if (status === 422) {
    return 'El ajuste no es válido. La potencia y la tolerancia tienen que ser mayores que cero, y la tolerancia no puede superar la potencia.'
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'No se pudo confirmar la firma. Intentá de nuevo.'
}
