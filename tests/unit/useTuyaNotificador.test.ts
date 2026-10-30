import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { obtenerEstadoNotificador } from '@/core/services/tuya.service'
import { useTuyaNotificador } from '@/features/telemetria/composables/useTuyaNotificador'

vi.mock('@/core/services/tuya.service', () => ({
  obtenerEstadoNotificador: vi.fn(),
}))

const ESTADO = {
  alarmaActiva: false,
  potenciaAdquiridaW: 5000,
  potenciaContratadaW: 10000,
  porcentajeUso: 50,
  ultimoEvento: new Date('2026-10-29T12:00:00Z'),
}

// #97: el GET del backend publica comandos MQTT a la alarma sonora (#98). Apagado por defecto.
describe('useTuyaNotificador — flag VITE_FEATURE_TUYA_NOTIFICADOR', () => {
  beforeEach(() => {
    vi.mocked(obtenerEstadoNotificador).mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('sin el flag no llama al notificador ni marca cargando (T1)', async () => {
    vi.stubEnv('VITE_FEATURE_TUYA_NOTIFICADOR', '')
    const { cargar, estado, cargando, habilitado } = useTuyaNotificador(null)

    await cargar('p1')

    expect(habilitado.value).toBe(false)
    expect(obtenerEstadoNotificador).not.toHaveBeenCalled()
    expect(estado.value).toBeNull()
    expect(cargando.value).toBe(false)
  })

  it('con el flag en "false" no llama al notificador (T2)', async () => {
    vi.stubEnv('VITE_FEATURE_TUYA_NOTIFICADOR', 'false')
    const { cargar, habilitado } = useTuyaNotificador('p1')

    await cargar()

    expect(habilitado.value).toBe(false)
    expect(obtenerEstadoNotificador).not.toHaveBeenCalled()
  })

  it('con el flag en "true" carga el estado de la planta (T3)', async () => {
    vi.stubEnv('VITE_FEATURE_TUYA_NOTIFICADOR', 'true')
    vi.mocked(obtenerEstadoNotificador).mockResolvedValueOnce(ESTADO)
    const { cargar, estado, habilitado } = useTuyaNotificador(null)

    await cargar('p1')

    expect(habilitado.value).toBe(true)
    expect(obtenerEstadoNotificador).toHaveBeenCalledWith('p1')
    expect(estado.value).toEqual(ESTADO)
  })

  it('con el flag en "true" y el servicio fallando, deja el error y sin estado (T4)', async () => {
    vi.stubEnv('VITE_FEATURE_TUYA_NOTIFICADOR', 'true')
    vi.mocked(obtenerEstadoNotificador).mockRejectedValueOnce(new Error('Error de conexión'))
    const { cargar, estado, error } = useTuyaNotificador(null)

    await cargar('p1')

    expect(estado.value).toBeNull()
    expect(error.value).toBe('Error de conexión')
  })
})
