import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useProduccionStore } from '@/features/disponibilidad/stores/produccion'

describe('useProduccionStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('inicia sin resumen y sin simulación activa', () => {
    const store = useProduccionStore()
    expect(store.resumen).toBeNull()
    expect(store.simulando).toBe(false)
    expect(store.calidadPorcentaje).toBe(0)
    expect(store.eficienciaPorcentaje).toBe(0)
  })

  it('genera un resumen mock con serie horaria al cargar', () => {
    const store = useProduccionStore()
    store.cargarMock()

    expect(store.resumen).not.toBeNull()
    expect(store.resumen?.serieHoraria.length).toBeGreaterThan(0)
    expect(store.resumen?.bolsasTotales).toBeGreaterThan(0)
    expect(store.resumen?.velocidadTeoricaBolsasHora).toBe(1200)
  })

  it('calcula calidad como bolsas sobre el máximo entre manijas e impresiones', () => {
    const store = useProduccionStore()
    store.cargarMock()
    if (store.resumen) {
      store.resumen.bolsasTotales = 900
      store.resumen.manijasTotales = 1000
      store.resumen.impresionesTotales = 950
    }
    expect(store.calidadPorcentaje).toBeCloseTo(90, 5)
  })

  it('calcula eficiencia como bolsas reales sobre velocidad teórica x horas', () => {
    const store = useProduccionStore()
    store.cargarMock()
    if (store.resumen) {
      store.resumen.bolsasTotales = 3600
      store.resumen.velocidadTeoricaBolsasHora = 1200
      store.resumen.horasTranscurridas = 4
    }
    // 3600 / (1200 * 4) = 75%
    expect(store.eficienciaPorcentaje).toBeCloseTo(75, 5)
  })

  it('arranca y detiene la simulación incrementando los contadores periódicamente', () => {
    vi.useFakeTimers()
    const store = useProduccionStore()

    store.iniciarSimulacion()
    expect(store.simulando).toBe(true)
    const bolsasIniciales = store.resumen?.bolsasTotales ?? 0

    vi.advanceTimersByTime(3000)
    expect(store.resumen?.bolsasTotales ?? 0).toBeGreaterThan(bolsasIniciales)

    store.detenerSimulacion()
    expect(store.simulando).toBe(false)

    const bolsasTrasDetener = store.resumen?.bolsasTotales ?? 0
    vi.advanceTimersByTime(6000)
    expect(store.resumen?.bolsasTotales ?? 0).toBe(bolsasTrasDetener)
  })

  it('no arranca una segunda simulación si ya está en curso', () => {
    vi.useFakeTimers()
    const store = useProduccionStore()

    store.iniciarSimulacion()
    const intervaloId = store.intervaloId
    store.iniciarSimulacion()
    expect(store.intervaloId).toBe(intervaloId)

    store.detenerSimulacion()
  })
})
