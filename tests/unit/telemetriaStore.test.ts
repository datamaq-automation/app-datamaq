import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import {
  listarEnergias,
  listarInstantaneas,
  obtenerUltimaTelemetria,
} from '@/core/services/telemetry'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { acumuladoEnergia, lecturaInstantanea, telemetriaLatest } from '../fixtures'

vi.mock('@/core/services/telemetry', () => ({
  listarEnergias: vi.fn(),
  listarInstantaneas: vi.fn(),
  obtenerUltimaTelemetria: vi.fn(),
}))

const ultimaMock = vi.mocked(obtenerUltimaTelemetria)
const instantaneasMock = vi.mocked(listarInstantaneas)
const energiasMock = vi.mocked(listarEnergias)

describe('features/telemetria/stores/telemetria', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    ultimaMock.mockReset()
    instantaneasMock.mockReset()
    energiasMock.mockReset()
  })

  it('carga última telemetría', async () => {
    ultimaMock.mockResolvedValue(telemetriaLatest)
    const store = useTelemetriaStore()
    await store.cargarUltima('dev-1')
    expect(store.ultima).toEqual(telemetriaLatest)
    expect(ultimaMock).toHaveBeenCalledWith('dev-1')
  })

  it('carga instantáneas con hours por defecto', async () => {
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    const store = useTelemetriaStore()
    await store.cargarInstantaneas('dev-1')
    expect(store.instantaneas).toEqual([lecturaInstantanea])
    expect(instantaneasMock).toHaveBeenCalledWith('dev-1', undefined, 24)
  })

  it('carga energías con days por defecto', async () => {
    energiasMock.mockResolvedValue([acumuladoEnergia])
    const store = useTelemetriaStore()
    await store.cargarEnergias('dev-1')
    expect(store.energias).toEqual([acumuladoEnergia])
    expect(energiasMock).toHaveBeenCalledWith('dev-1', undefined, 7)
  })

  it('aplica mensaje en vivo actualizando ultima', () => {
    const store = useTelemetriaStore()
    store.aplicarMensajeEnVivo(lecturaInstantanea)
    expect(store.ultima?.instantanea).toEqual(lecturaInstantanea)
    expect(store.ultima?.device_id).toBe(lecturaInstantanea.dispositivo_id)
  })

  it('fija estado de conexión y evalúa getters reactivos', () => {
    const store = useTelemetriaStore()
    expect(store.estadoConexion).toBe('desconectado')
    expect(store.desconectado).toBe(true)
    expect(store.conectando).toBe(false)
    expect(store.conectado).toBe(false)

    store.fijarEstadoConexion('conectando')
    expect(store.estadoConexion).toBe('conectando')
    expect(store.conectando).toBe(true)
    expect(store.conectado).toBe(false)

    store.fijarEstadoConexion('conectado')
    expect(store.estadoConexion).toBe('conectado')
    expect(store.conectado).toBe(true)
    expect(store.conectando).toBe(false)

    store.fijarConectado(false)
    expect(store.estadoConexion).toBe('desconectado')
    expect(store.conectado).toBe(false)
  })

  it('captura rechazos no-Error en las tres cargas', async () => {
    ultimaMock.mockRejectedValue('plano')
    instantaneasMock.mockRejectedValue('plano')
    energiasMock.mockRejectedValue('plano')
    const store = useTelemetriaStore()
    await store.cargarUltima('dev-1')
    expect(store.error).toBe('Error al cargar telemetría')
    await store.cargarInstantaneas('dev-1')
    expect(store.error).toBe('Error al cargar histórico de potencia')
    await store.cargarEnergias('dev-1')
    expect(store.error).toBe('Error al cargar histórico de energía')
  })
})
