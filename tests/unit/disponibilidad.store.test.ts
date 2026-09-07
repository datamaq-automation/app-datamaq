import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useDisponibilidadStore } from '@/features/disponibilidad/stores/disponibilidad'
import * as service from '@/core/services/disponibilidadService'
import type { MetricasOEEResponse } from '@/core/types/disponibilidad'

vi.mock('@/core/services/disponibilidadService', () => ({
  obtenerMetricasOEE: vi.fn(),
}))

const metricasMock: MetricasOEEResponse = {
  maquina_id: 'maq-prensa-01',
  periodo_inicio: '2026-08-31T11:15:00Z',
  periodo_fin: '2026-09-07T11:15:00Z',
  tiempo_total_segundos: 604800.0,
  tiempo_marcha_segundos: 423360.0,
  tiempo_parada_programada_segundos: 86400.0,
  tiempo_parada_no_programada_segundos: 95040.0,
  disponibilidad_oee_porcentaje: 86.5,
  mtbf_horas: 48.0,
  mttr_horas: 5.2,
  cantidad_paradas_no_programadas: 2,
  cantidad_paradas_programadas: 1,
  cantidad_ciclos_marcha: 4,
}

describe('useDisponibilidadStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('inicia con estado por defecto', () => {
    const store = useDisponibilidadStore()
    expect(store.metricas).toBeNull()
    expect(store.cargando).toBe(false)
    expect(store.error).toBeNull()
    expect(store.dias).toBe(7)
    expect(store.categoriaOee).toBe('aceptable')
  })

  it('clasifica categoría normativa según porcentaje OEE', () => {
    const store = useDisponibilidadStore()

    store.metricas = { ...metricasMock, disponibilidad_oee_porcentaje: 88.0 }
    expect(store.categoriaOee).toBe('excelente')

    store.metricas = { ...metricasMock, disponibilidad_oee_porcentaje: 75.0 }
    expect(store.categoriaOee).toBe('aceptable')

    store.metricas = { ...metricasMock, disponibilidad_oee_porcentaje: 65.0 }
    expect(store.categoriaOee).toBe('critico')
  })

  it('calcula tiempo planificado correctamente (Total - Parada Programada)', () => {
    const store = useDisponibilidadStore()
    store.metricas = metricasMock
    // 604800 - 86400 = 518400
    expect(store.tiempoPlanificadoSegundos).toBe(518400.0)
  })

  it('carga métricas exitosamente', async () => {
    vi.mocked(service.obtenerMetricasOEE).mockResolvedValueOnce(metricasMock)
    const store = useDisponibilidadStore()

    await store.cargarMetricas('maq-prensa-01', 15)

    expect(store.dias).toBe(15)
    expect(service.obtenerMetricasOEE).toHaveBeenCalledWith('maq-prensa-01', { dias: 15 })
    expect(store.metricas).toEqual(metricasMock)
    expect(store.cargando).toBe(false)
    expect(store.error).toBeNull()
  })

  it('captura errores al cargar métricas', async () => {
    vi.mocked(service.obtenerMetricasOEE).mockRejectedValueOnce(new Error('Fallo de red'))
    const store = useDisponibilidadStore()

    await store.cargarMetricas('maq-prensa-01')

    expect(store.metricas).toBeNull()
    expect(store.cargando).toBe(false)
    expect(store.error).toBe('Fallo de red')
  })
})
