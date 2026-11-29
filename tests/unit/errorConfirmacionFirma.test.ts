import { describe, expect, it } from 'vitest'
import { mensajeErrorConfirmacionFirma } from '@/features/maquinas/errorConfirmacionFirma'

function conStatus(status: number, mensaje = 'detalle técnico'): Error {
  return Object.assign(new Error(mensaje), { status })
}

describe('mensajeErrorConfirmacionFirma (#208)', () => {
  it('403: explica que falta el rol de escritura', () => {
    expect(mensajeErrorConfirmacionFirma(conStatus(403))).toContain('No tenés permiso')
  })

  it('404: la carga no existe o es de otra organización', () => {
    expect(mensajeErrorConfirmacionFirma(conStatus(404))).toContain(
      'no pertenece a tu organización',
    )
  })

  it('409: no es una firma inferida o no tiene firma', () => {
    expect(mensajeErrorConfirmacionFirma(conStatus(409))).toContain('no se puede confirmar')
  })

  it('422: el ajuste no es válido', () => {
    expect(mensajeErrorConfirmacionFirma(conStatus(422))).toContain('El ajuste no es válido')
  })

  it('usa el mensaje del error cuando no es un estado conocido', () => {
    expect(mensajeErrorConfirmacionFirma(conStatus(500, 'Ocurrió un error en el servidor'))).toBe(
      'Ocurrió un error en el servidor',
    )
  })

  it('usa un mensaje genérico si no hay mensaje', () => {
    expect(mensajeErrorConfirmacionFirma('algo raro')).toBe(
      'No se pudo confirmar la firma. Intentá de nuevo.',
    )
  })

  it('no interpreta mal un valor nulo', () => {
    expect(mensajeErrorConfirmacionFirma(null)).toBe(
      'No se pudo confirmar la firma. Intentá de nuevo.',
    )
  })
})
