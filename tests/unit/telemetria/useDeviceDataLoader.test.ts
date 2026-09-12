import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useDeviceDataLoader } from '@/features/telemetria/composables/useDeviceDataLoader'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { dispositivoValido } from '../../fixtures'

describe('features/telemetria/composables/useDeviceDataLoader', () => {
  let dispositivosStore: ReturnType<typeof useDispositivosStore>
  let telemetriaStore: ReturnType<typeof useTelemetriaStore>
  let alertasStore: ReturnType<typeof useAlertasStore>

  beforeEach(() => {
    setActivePinia(createPinia())
    dispositivosStore = useDispositivosStore()
    telemetriaStore = useTelemetriaStore()
    alertasStore = useAlertasStore()
  })

  it('cargarDispositivos delega en dispositivosStore.cargarCatalogo', async () => {
    const spy = vi.spyOn(dispositivosStore, 'cargarCatalogo').mockResolvedValue(undefined)
    const { cargarDispositivos } = useDeviceDataLoader()

    await cargarDispositivos()
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('cargarHistorico actualiza idCargadoActualmente e invoca en paralelo todas las consultas con forzar=false por defecto', async () => {
    const spyUltima = vi.spyOn(telemetriaStore, 'cargarUltima').mockResolvedValue(undefined as any)
    const spyInst = vi
      .spyOn(telemetriaStore, 'cargarInstantaneas')
      .mockResolvedValue(undefined as any)
    const spyHisto = vi
      .spyOn(telemetriaStore, 'cargarInstantaneasHistograma')
      .mockResolvedValue(undefined as any)
    const spyEnergias = vi
      .spyOn(telemetriaStore, 'cargarEnergiasAgregadas')
      .mockResolvedValue(undefined as any)
    const spyFasorial = vi
      .spyOn(telemetriaStore, 'cargarDiagnosticoFasorial')
      .mockResolvedValue(undefined as any)
    const spyAlertas = vi.spyOn(alertasStore, 'cargar').mockResolvedValue(undefined as any)

    telemetriaStore.ventanaHorasActiva = 48

    const { cargarHistorico, idCargadoActualmente } = useDeviceDataLoader()
    expect(idCargadoActualmente.value).toBeNull()

    await cargarHistorico('dev-42')

    expect(idCargadoActualmente.value).toBe('dev-42')
    expect(spyUltima).toHaveBeenCalledWith('dev-42')
    expect(spyInst).toHaveBeenCalledWith('dev-42', 48, false)
    expect(spyHisto).toHaveBeenCalledWith('dev-42')
    expect(spyEnergias).toHaveBeenCalledWith('dev-42', 'day', 30)
    expect(spyFasorial).toHaveBeenCalledWith('dev-42')
    expect(spyAlertas).toHaveBeenCalledWith('dev-42')
  })

  it('cargarHistorico propaga forzar=true y es tolerante a rechazos individuales (Promise.allSettled)', async () => {
    vi.spyOn(telemetriaStore, 'cargarUltima').mockRejectedValue(new Error('Fallo de red'))
    const spyInst = vi
      .spyOn(telemetriaStore, 'cargarInstantaneas')
      .mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarInstantaneasHistograma').mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarEnergiasAgregadas').mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarDiagnosticoFasorial').mockResolvedValue(undefined as any)
    vi.spyOn(alertasStore, 'cargar').mockResolvedValue(undefined as any)

    const { cargarHistorico, idCargadoActualmente } = useDeviceDataLoader()

    await expect(cargarHistorico('dev-error', true)).resolves.not.toThrow()
    expect(idCargadoActualmente.value).toBe('dev-error')
    expect(spyInst).toHaveBeenCalledWith('dev-error', expect.any(Number), true)
  })

  it('recargarTelemetria usa el deviceId explicito cuando se le proporciona', async () => {
    const spyInst = vi
      .spyOn(telemetriaStore, 'cargarInstantaneas')
      .mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarUltima').mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarInstantaneasHistograma').mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarEnergiasAgregadas').mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarDiagnosticoFasorial').mockResolvedValue(undefined as any)
    vi.spyOn(alertasStore, 'cargar').mockResolvedValue(undefined as any)

    const { recargarTelemetria, idCargadoActualmente } = useDeviceDataLoader()
    await recargarTelemetria('dev-explicito')

    expect(idCargadoActualmente.value).toBe('dev-explicito')
    expect(spyInst).toHaveBeenCalledWith('dev-explicito', expect.any(Number), true)
  })

  it('recargarTelemetria usa el dispositivo seleccionado en store cuando no se le pasa deviceId', async () => {
    dispositivosStore.catalogo = [dispositivoValido]
    dispositivosStore.seleccionadoId = dispositivoValido.id

    const spyInst = vi
      .spyOn(telemetriaStore, 'cargarInstantaneas')
      .mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarUltima').mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarInstantaneasHistograma').mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarEnergiasAgregadas').mockResolvedValue(undefined as any)
    vi.spyOn(telemetriaStore, 'cargarDiagnosticoFasorial').mockResolvedValue(undefined as any)
    vi.spyOn(alertasStore, 'cargar').mockResolvedValue(undefined as any)

    const { recargarTelemetria, idCargadoActualmente } = useDeviceDataLoader()
    await recargarTelemetria()

    expect(idCargadoActualmente.value).toBe(dispositivoValido.id)
    expect(spyInst).toHaveBeenCalledWith(dispositivoValido.id, expect.any(Number), true)
  })

  it('recargarTelemetria no hace nada si no hay deviceId explicito ni dispositivo seleccionado (rama if targetId false)', async () => {
    dispositivosStore.catalogo = []
    dispositivosStore.seleccionadoId = null

    const spyInst = vi.spyOn(telemetriaStore, 'cargarInstantaneas')
    const { recargarTelemetria, idCargadoActualmente } = useDeviceDataLoader()

    await recargarTelemetria()

    expect(idCargadoActualmente.value).toBeNull()
    expect(spyInst).not.toHaveBeenCalled()
  })
})
