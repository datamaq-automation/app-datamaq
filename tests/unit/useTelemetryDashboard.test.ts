import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import {
  listarAlertas,
  listarDispositivos,
  listarEnergias,
  listarInstantaneas,
  obtenerUltimaTelemetria,
} from '@/core/services/telemetry'
import { useTelemetryDashboard } from '@/features/telemetria/composables/useTelemetryDashboard'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import {
  acumuladoEnergia,
  alertaValida,
  dispositivoValido,
  lecturaInstantanea,
  telemetriaLatest,
} from '../fixtures'

vi.mock('@/core/services/telemetry', () => ({
  listarDispositivos: vi.fn(),
  obtenerUltimaTelemetria: vi.fn(),
  listarInstantaneas: vi.fn(),
  listarEnergias: vi.fn(),
  listarAlertas: vi.fn(),
}))

const { conectarMock, desconectarMock } = vi.hoisted(() => ({
  conectarMock: vi.fn(),
  desconectarMock: vi.fn(),
}))

vi.mock('@/core/services/websocket', () => ({
  WebSocketClient: class {
    conectar = conectarMock
    desconectar = desconectarMock
  },
  extraerDeviceIdDeTopic: vi.fn(),
  extraerSubtopico: vi.fn(),
  normalizarLecturaInstantanea: vi.fn(),
}))

const listarDispositivosMock = vi.mocked(listarDispositivos)
const ultimaMock = vi.mocked(obtenerUltimaTelemetria)
const instantaneasMock = vi.mocked(listarInstantaneas)
const energiasMock = vi.mocked(listarEnergias)
const alertasMock = vi.mocked(listarAlertas)

describe('features/telemetria/composables/useTelemetryDashboard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    listarDispositivosMock.mockReset()
    ultimaMock.mockReset()
    instantaneasMock.mockReset()
    energiasMock.mockReset()
    alertasMock.mockReset()
    conectarMock.mockReset()
    desconectarMock.mockReset()
  })

  it('carga dispositivos y selecciona el primero', async () => {
    listarDispositivosMock.mockResolvedValue([dispositivoValido])
    const { cargarDispositivos, dispositivoSeleccionado } = useTelemetryDashboard()
    await cargarDispositivos()
    expect(dispositivoSeleccionado.value?.id).toBe('dev-1')
  })

  it('carga histórico de un dispositivo en paralelo', async () => {
    ultimaMock.mockResolvedValue(telemetriaLatest)
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    energiasMock.mockResolvedValue([acumuladoEnergia])
    alertasMock.mockResolvedValue([alertaValida])
    const { cargarHistorico } = useTelemetryDashboard()
    await cargarHistorico('dev-1')
    expect(useTelemetriaStore().ultima).toEqual(telemetriaLatest)
    expect(useTelemetriaStore().instantaneas).toEqual([lecturaInstantanea])
    expect(useTelemetriaStore().energias).toEqual([acumuladoEnergia])
    expect(useAlertasStore().items).toEqual([alertaValida])
  })

  it('selecciona dispositivo en el store', () => {
    const { seleccionarDispositivo } = useTelemetryDashboard()
    seleccionarDispositivo('dev-2')
    expect(useDispositivosStore().seleccionadoId).toBe('dev-2')
  })

  it('conecta el websocket al llamar conectarEnVivo', () => {
    const { conectarEnVivo } = useTelemetryDashboard()
    conectarEnVivo()
    expect(conectarMock).toHaveBeenCalledTimes(1)
  })
})
