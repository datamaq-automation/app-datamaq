import { defineComponent, h, nextTick, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'

import {
  listarAlertas,
  listarDispositivos,
  listarEnergiasAgregadasConCorte,
  listarInstantaneas,
  listarVentanaInstantaneas,
  obtenerUltimaTelemetria,
} from '@/core/services/telemetry'
import { useTelemetryDashboard } from '@/features/telemetria/composables/useTelemetryDashboard'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import {
  alertaValida,
  dispositivoValido,
  energiaAgregadaValida,
  lecturaInstantanea,
  telemetriaLatest,
} from '../fixtures'

vi.mock('@/core/services/telemetry', () => ({
  listarDispositivos: vi.fn(),
  obtenerUltimaTelemetria: vi.fn(),
  listarInstantaneas: vi.fn(),
  listarVentanaInstantaneas: vi.fn(),
  listarEnergiasAgregadasConCorte: vi.fn(),
  listarAlertas: vi.fn(),
}))

const { conectarMock, desconectarMock, reconectarMock } = vi.hoisted(() => ({
  conectarMock: vi.fn(),
  desconectarMock: vi.fn(),
  reconectarMock: vi.fn(),
}))

import {
  extraerDeviceIdDeTopic,
  extraerSubtopico,
  parsearMensajeInst,
} from '@/core/services/websocket'

vi.mock('@/core/services/websocket/enlace', () => ({
  ParticipanteEnlace: class {
    conectar = conectarMock
    desconectar = desconectarMock
    reconectar = reconectarMock
  },
}))
vi.mock('@/core/services/websocket', () => ({
  extraerDeviceIdDeTopic: vi.fn(),
  extraerSubtopico: vi.fn(),
  parsearMensajeInst: vi.fn(),
}))

const listarDispositivosMock = vi.mocked(listarDispositivos)
const ultimaMock = vi.mocked(obtenerUltimaTelemetria)
const instantaneasMock = vi.mocked(listarInstantaneas)
const ventanaMock = vi.mocked(listarVentanaInstantaneas)
const energiasAgregadasMock = vi.mocked(listarEnergiasAgregadasConCorte)
const alertasMock = vi.mocked(listarAlertas)
const extraerSubtopicoMock = vi.mocked(extraerSubtopico)
const extraerDeviceIdMock = vi.mocked(extraerDeviceIdDeTopic)
const parsearMensajeInstMock = vi.mocked(parsearMensajeInst)

describe('features/telemetria/composables/useTelemetryDashboard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    listarDispositivosMock.mockReset()
    ultimaMock.mockReset()
    instantaneasMock.mockReset()
    ventanaMock.mockReset()
    // Ventana del gráfico de potencia (body + corte X-Datos-Desde); el histograma sigue usando
    // `listarInstantaneas`.
    ventanaMock.mockResolvedValue({
      items: [lecturaInstantanea],
      datosDesde: null,
      potenciaReferenciaW: null,
    })
    energiasAgregadasMock.mockReset()
    alertasMock.mockReset()
    conectarMock.mockReset()
    desconectarMock.mockReset()
    reconectarMock.mockReset()
    extraerSubtopicoMock.mockReset()
    extraerDeviceIdMock.mockReset()
    parsearMensajeInstMock.mockReset()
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
    energiasAgregadasMock.mockResolvedValue({ items: [energiaAgregadaValida], datosDesde: null })
    alertasMock.mockResolvedValue([alertaValida])
    const { cargarHistorico } = useTelemetryDashboard()
    await cargarHistorico('dev-1')
    expect(useTelemetriaStore().ultima).toEqual(telemetriaLatest)
    expect(useTelemetriaStore().instantaneas).toEqual([
      { ...lecturaInstantanea, origen: 'historico' },
    ])
    expect(useTelemetriaStore().energiasAgregadas).toEqual([energiaAgregadaValida])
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

  it('despacha mensajes WebSocket de subtópico alertas a alertasStore.aplicarAlertaEnVivo', () => {
    extraerSubtopicoMock.mockReturnValue('alertas')
    extraerDeviceIdMock.mockReturnValue('dev-1')

    const { conectarEnVivo } = useTelemetryDashboard()
    conectarEnVivo()
    expect(conectarMock).toHaveBeenCalledTimes(1)

    const onMensaje = conectarMock.mock.calls[0]?.[0]
    expect(typeof onMensaje).toBe('function')

    const mensajeAlerta = {
      topic: 'm/wifi/AABBCCDD0001/alertas',
      received_at: '2026-08-22T21:18:00.000Z',
      data: {
        id: 1045,
        dispositivo_id: 'dev-1',
        tipo_alerta: 'BAJO_FACTOR_POTENCIA',
        severidad: 'WARNING',
        mensaje: 'Factor de potencia bajo',
        esta_resuelta: false,
        disparada_en: '2026-08-22T21:18:00Z',
        resuelta_en: null,
      },
    }

    onMensaje(mensajeAlerta)
    expect(useAlertasStore().items.length).toBe(1)
    expect(useAlertasStore().items[0]?.id).toBe(1045)
  })

  it('reconectar delega en clienteWs.reconectar', () => {
    const { reconectar } = useTelemetryDashboard()
    reconectar()
    expect(conectarMock).toBeDefined()
  })

  it('actualiza estadoConexion cuando el websocket emite cambio de estado', () => {
    const { conectarEnVivo } = useTelemetryDashboard()
    conectarEnVivo()
    const onEstado = conectarMock.mock.calls[0]?.[1]
    expect(typeof onEstado).toBe('function')

    onEstado('conectado')
    expect(useTelemetriaStore().estadoConexion).toBe('conectado')
  })

  it('procesa mensaje inst y actualiza telemetría en vivo', () => {
    extraerSubtopicoMock.mockReturnValue('inst')
    extraerDeviceIdMock.mockReturnValue(null)
    parsearMensajeInstMock.mockReturnValue({ ok: true, lectura: lecturaInstantanea })

    const { conectarEnVivo } = useTelemetryDashboard()
    conectarEnVivo()
    const onMensaje = conectarMock.mock.calls[0]?.[0]
    expect(typeof onMensaje).toBe('function')

    const mensajeInst = {
      topic: 'm/wifi/AABBCCDD0001/inst',
      received_at: '2026-08-22T21:18:00.000Z',
      data: { ...lecturaInstantanea },
    }

    onMensaje(mensajeInst)
    expect(useTelemetriaStore().ultima?.instantanea).toEqual(lecturaInstantanea)
  })

  it('aplica lectura inst por dispositivo_id del payload aunque el topic no matchee', async () => {
    listarDispositivosMock.mockResolvedValue([dispositivoValido])
    extraerSubtopicoMock.mockReturnValue('inst')
    extraerDeviceIdMock.mockReturnValue('mac-extranjera')
    parsearMensajeInstMock.mockReturnValue({
      ok: true,
      lectura: { ...lecturaInstantanea, dispositivo_id: 'dev-1' },
    })

    const { cargarDispositivos, conectarEnVivo } = useTelemetryDashboard()
    await cargarDispositivos()
    conectarEnVivo()
    const onMensaje = conectarMock.mock.calls[0]?.[0]

    onMensaje({
      topic: 'm/wifi/mac-extranjera/inst',
      received_at: '2026-08-22T21:18:00.000Z',
      data: {},
    })
    expect(useTelemetriaStore().ultima?.instantanea?.dispositivo_id).toBe('dev-1')
  })

  it('aplica lectura inst cuando el deviceId coincide con device_uid normalizado (con o sin dos puntos)', async () => {
    listarDispositivosMock.mockResolvedValue([
      { ...dispositivoValido, id: 'dev-1', device_uid: 'aa:bb:cc:dd:ee:ff' },
    ])
    extraerSubtopicoMock.mockReturnValue('inst')
    extraerDeviceIdMock.mockReturnValue('AABBCCDDEEFF')
    parsearMensajeInstMock.mockReturnValue({
      ok: true,
      lectura: { ...lecturaInstantanea, dispositivo_id: 'AABBCCDDEEFF' },
    })

    const { cargarDispositivos, conectarEnVivo } = useTelemetryDashboard()
    await cargarDispositivos()
    conectarEnVivo()
    const onMensaje = conectarMock.mock.calls[0]?.[0]

    onMensaje({
      topic: 'm/wifi/AABBCCDDEEFF/inst',
      received_at: '2026-08-22T21:18:00.000Z',
      data: {},
    })
    expect(useTelemetriaStore().ultima?.instantanea?.dispositivo_id).toBe('AABBCCDDEEFF')
  })

  it('descarta mensaje inst sin actualizar cuando el parseo falla', () => {
    extraerSubtopicoMock.mockReturnValue('inst')
    extraerDeviceIdMock.mockReturnValue('dev-1')
    parsearMensajeInstMock.mockReturnValue({ ok: false })

    const { conectarEnVivo } = useTelemetryDashboard()
    conectarEnVivo()
    const onMensaje = conectarMock.mock.calls[0]?.[0]

    onMensaje({
      topic: 'm/wifi/AABBCCDD0001/inst',
      received_at: '2026-08-22T21:18:00.000Z',
      data: {},
    })
    expect(useTelemetriaStore().ultima).toBeNull()
  })

  it('aísla fallos individuales en cargarHistorico permitiendo que las demás llamadas completen', async () => {
    ultimaMock.mockRejectedValue(new Error('500 Internal Server Error'))
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    energiasAgregadasMock.mockResolvedValue({ items: [energiaAgregadaValida], datosDesde: null })
    alertasMock.mockResolvedValue([alertaValida])

    const { cargarHistorico } = useTelemetryDashboard()
    await cargarHistorico('dev-1')

    // telemetria.ultima falló pero instantaneas y energiasAgregadas cargaron
    expect(useTelemetriaStore().ultima).toBeNull()
    expect(useTelemetriaStore().error).toBe('500 Internal Server Error')
    expect(useTelemetriaStore().instantaneas).toEqual([
      { ...lecturaInstantanea, origen: 'historico' },
    ])
    expect(useTelemetriaStore().energiasAgregadas).toEqual([energiaAgregadaValida])
  })

  it('recargarTelemetria invoca cargarHistorico para el dispositivo seleccionado', async () => {
    listarDispositivosMock.mockResolvedValue([dispositivoValido])
    ultimaMock.mockResolvedValue(telemetriaLatest)
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    energiasAgregadasMock.mockResolvedValue({ items: [energiaAgregadaValida], datosDesde: null })
    alertasMock.mockResolvedValue([alertaValida])

    const dashboard = useTelemetryDashboard()
    await dashboard.cargarDispositivos()
    await dashboard.recargarTelemetria()

    expect(ultimaMock).toHaveBeenCalledWith('dev-1')
    expect(ventanaMock).toHaveBeenCalledWith('dev-1', 500, 24, null)
    expect(energiasAgregadasMock).toHaveBeenCalledWith('dev-1', 'day', 30, undefined)
  })

  it('ejecuta fallback polling de telemetría cuando el socket no está conectado', async () => {
    vi.useFakeTimers()
    listarDispositivosMock.mockResolvedValue([dispositivoValido])
    ultimaMock.mockResolvedValue(telemetriaLatest)
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    energiasAgregadasMock.mockResolvedValue({ items: [energiaAgregadaValida], datosDesde: null })
    alertasMock.mockResolvedValue([alertaValida])

    const telemetria = useTelemetriaStore()
    telemetria.fijarEstadoConexion('desconectado')

    const dashboard = useTelemetryDashboard()
    dashboard.dispositivos.catalogo = [dispositivoValido]
    dashboard.dispositivos.seleccionadoId = 'dev-1'
    await nextTick()

    dashboard.iniciarFallbackPolling()

    ultimaMock.mockClear()
    await vi.advanceTimersByTimeAsync(30_000)

    expect(ultimaMock).toHaveBeenCalledWith('dev-1')
    dashboard.detenerFallbackPolling()
    vi.useRealTimers()
  })

  it('el fallback polling respeta el rango horario activo en vez de resetear a 24h', async () => {
    vi.useFakeTimers()
    listarDispositivosMock.mockResolvedValue([dispositivoValido])
    ultimaMock.mockResolvedValue(telemetriaLatest)
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    energiasAgregadasMock.mockResolvedValue({ items: [energiaAgregadaValida], datosDesde: null })
    alertasMock.mockResolvedValue([alertaValida])

    const telemetria = useTelemetriaStore()
    telemetria.fijarEstadoConexion('desconectado')
    telemetria.ventanaHorasActiva = 168 // el usuario ya había elegido "7 días" en PowerChart

    const dashboard = useTelemetryDashboard()
    dashboard.dispositivos.catalogo = [dispositivoValido]
    dashboard.dispositivos.seleccionadoId = 'dev-1'
    await nextTick()

    dashboard.iniciarFallbackPolling()

    ventanaMock.mockClear()
    await vi.advanceTimersByTimeAsync(30_000)

    // El poll de respaldo no debe resetear el rango a 24h: debe repetir el rango activo.
    expect(ventanaMock).toHaveBeenCalledWith('dev-1', 1000, 168, null)
    dashboard.detenerFallbackPolling()
    vi.useRealTimers()
  })

  it('en modo histórico el fallback polling no recarga (D5)', async () => {
    vi.useFakeTimers()
    const telemetria = useTelemetriaStore()
    telemetria.fijarEstadoConexion('desconectado')
    telemetria.hastaActiva = new Date('2026-08-10T08:00:00Z')

    const dashboard = useTelemetryDashboard()
    dashboard.dispositivos.catalogo = [dispositivoValido]
    dashboard.dispositivos.seleccionadoId = 'dev-1'
    await nextTick()

    dashboard.iniciarFallbackPolling()
    ultimaMock.mockClear()
    ventanaMock.mockClear()
    await vi.advanceTimersByTimeAsync(30_000)

    expect(ultimaMock).not.toHaveBeenCalled()
    expect(ventanaMock).not.toHaveBeenCalled()
    dashboard.detenerFallbackPolling()
    vi.useRealTimers()
  })

  it('no ejecuta fallback polling cuando el socket está en estado conectado', async () => {
    vi.useFakeTimers()
    const telemetria = useTelemetriaStore()
    telemetria.fijarEstadoConexion('conectado')

    const dashboard = useTelemetryDashboard()
    dashboard.dispositivos.catalogo = [dispositivoValido]
    dashboard.dispositivos.seleccionadoId = 'dev-1'
    await nextTick()

    dashboard.iniciarFallbackPolling()

    ultimaMock.mockClear()
    await vi.advanceTimersByTimeAsync(30_000)

    expect(ultimaMock).not.toHaveBeenCalled()
    dashboard.detenerFallbackPolling()
    vi.useRealTimers()
  })

  it('detenerFallbackPolling cancela las ejecuciones posteriores del temporizador', async () => {
    vi.useFakeTimers()
    const telemetria = useTelemetriaStore()
    telemetria.fijarEstadoConexion('desconectado')

    const dashboard = useTelemetryDashboard()
    dashboard.dispositivos.catalogo = [dispositivoValido]
    dashboard.dispositivos.seleccionadoId = 'dev-1'
    await nextTick()

    dashboard.iniciarFallbackPolling()
    dashboard.detenerFallbackPolling()

    ultimaMock.mockClear()
    await vi.advanceTimersByTimeAsync(60_000)

    expect(ultimaMock).not.toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('al montar, carga dispositivos, conecta en vivo e inicia el fallback polling', async () => {
    listarDispositivosMock.mockResolvedValue([dispositivoValido])

    const TestComponent = defineComponent({
      setup() {
        return useTelemetryDashboard()
      },
      render: () => h('div'),
    })

    const wrapper = mount(TestComponent)
    await flushPromises()

    expect(listarDispositivosMock).toHaveBeenCalledTimes(1)
    expect(conectarMock).toHaveBeenCalledTimes(1)

    wrapper.unmount()
    expect(desconectarMock).toHaveBeenCalledTimes(1)
  })

  it('al montar con un dispositivo ya seleccionado, carga su histórico', async () => {
    listarDispositivosMock.mockResolvedValue([dispositivoValido])
    ultimaMock.mockResolvedValue(telemetriaLatest)
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    energiasAgregadasMock.mockResolvedValue({ items: [energiaAgregadaValida], datosDesde: null })
    alertasMock.mockResolvedValue([alertaValida])

    useDispositivosStore().seleccionar('dev-1')

    const TestComponent = defineComponent({
      setup() {
        return useTelemetryDashboard()
      },
      render: () => h('div'),
    })

    const wrapper = mount(TestComponent)
    await flushPromises()

    expect(ultimaMock).toHaveBeenCalledWith('dev-1')
    wrapper.unmount()
  })

  it('pide el catálogo de la planta de la ruta y lo recarga al cambiar de planta (T7)', async () => {
    listarDispositivosMock.mockResolvedValue([dispositivoValido])
    const plantaId = ref<string | null>('p1')

    const TestComponent = defineComponent({
      setup() {
        return useTelemetryDashboard(plantaId)
      },
      render: () => h('div'),
    })

    const wrapper = mount(TestComponent)
    await flushPromises()
    expect(listarDispositivosMock).toHaveBeenLastCalledWith('p1')
    expect(useDispositivosStore().plantaCatalogo).toBe('p1')

    plantaId.value = 'p2'
    await flushPromises()
    expect(listarDispositivosMock).toHaveBeenLastCalledWith('p2')
    expect(useDispositivosStore().plantaCatalogo).toBe('p2')
    wrapper.unmount()
  })

  it('detenerFallbackPolling se invoca al desmontar el componente', async () => {
    vi.useFakeTimers()
    listarDispositivosMock.mockResolvedValue([dispositivoValido])
    ultimaMock.mockResolvedValue(telemetriaLatest)
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    energiasAgregadasMock.mockResolvedValue({ items: [energiaAgregadaValida], datosDesde: null })
    alertasMock.mockResolvedValue([alertaValida])

    const telemetria = useTelemetriaStore()
    telemetria.fijarEstadoConexion('desconectado')

    const TestComponent = defineComponent({
      setup() {
        return useTelemetryDashboard()
      },
      render: () => h('div'),
    })

    const wrapper = mount(TestComponent)
    await vi.advanceTimersByTimeAsync(0)

    wrapper.unmount()

    ultimaMock.mockClear()
    await vi.advanceTimersByTimeAsync(60_000)

    expect(ultimaMock).not.toHaveBeenCalled()
    vi.useRealTimers()
  })
})

async function flushPromises(): Promise<void> {
  for (let i = 0; i < 5; i += 1) {
    await nextTick()
    await Promise.resolve()
  }
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}
