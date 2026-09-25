import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/core/http/client'
import { obtenerAreasPlanta, obtenerNodosUnifilar } from '@/core/services/telemetry'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'
import { dispositivoValido } from '../fixtures'

vi.mock('@/core/services/telemetry', () => ({
  obtenerAreasPlanta: vi.fn(),
  obtenerNodosUnifilar: vi.fn(),
}))

const obtenerAreasMock = vi.mocked(obtenerAreasPlanta)
const obtenerNodosMock = vi.mocked(obtenerNodosUnifilar)

describe('features/telemetria/stores/jerarquiaDispositivos', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    obtenerAreasMock.mockReset()
    obtenerNodosMock.mockReset()
  })

  it('cargarJerarquia trae áreas y nodos en paralelo', async () => {
    obtenerAreasMock.mockResolvedValue({
      planta_id: 'planta-1',
      superficie_total_m2: 100,
      areas: [
        {
          area_id: 'area-1',
          nombre: 'Área 1',
          superficie_m2: 50,
          lineas_count: 1,
          dispositivos_activos_count: 1,
          dispositivos_total_count: 1,
          carga_promedio_kw: 5,
          coordenadas_layout: {
            x_porcentaje: 0,
            y_porcentaje: 0,
            ancho_porcentaje: 10,
            alto_porcentaje: 10,
          },
        },
      ],
    })
    obtenerNodosMock.mockResolvedValue({
      planta_id: 'planta-1',
      nombre_planta: 'Planta 1',
      nodos: [
        {
          id: 'nodo-1',
          parent_id: null,
          nombre: 'Alimentador 1',
          tipo: 'seccional',
          device_id: 'dev-1',
          es_virtual: false,
          orden: 0,
        },
      ],
    })

    const store = useJerarquiaDispositivosStore()
    await store.cargarJerarquia('planta-1')

    expect(store.areas).toHaveLength(1)
    expect(store.nodos).toHaveLength(1)
    expect(store.plantaId).toBe('planta-1')
    expect(store.error).toBeNull()
    expect(store.nombreNodo('nodo-1')).toBe('Alimentador 1')
    expect(store.nombreNodo('nodo-inexistente')).toBe('nodo-inexistente')
  })

  it('setea error si falla la carga por falla de red y sinPlantasConfiguradas es false', async () => {
    obtenerAreasMock.mockRejectedValue(new Error('Fallo de red'))
    obtenerNodosMock.mockResolvedValue({ planta_id: 'p', nombre_planta: 'P', nodos: [] })

    const store = useJerarquiaDispositivosStore()
    await store.cargarJerarquia()

    expect(store.error).toBe('Fallo de red')
    expect(store.sinPlantasConfiguradas).toBe(false)
  })

  it('marca sinPlantasConfiguradas en true y error en null cuando la API responde 404', async () => {
    obtenerAreasMock.mockRejectedValue(new ApiError('Not Found', 404))
    obtenerNodosMock.mockResolvedValue({ planta_id: 'p', nombre_planta: 'P', nodos: [] })

    const store = useJerarquiaDispositivosStore()
    await store.cargarJerarquia()

    expect(store.sinPlantasConfiguradas).toBe(true)
    expect(store.error).toBeNull()
  })

  it('un 404 pidiendo una planta concreta es "planta no permitida", no "sin plantas" (CU-6)', async () => {
    obtenerAreasMock.mockRejectedValue(new ApiError('planta_no_encontrada', 404))
    obtenerNodosMock.mockRejectedValue(new ApiError('planta_no_encontrada', 404))

    const store = useJerarquiaDispositivosStore()
    await store.cargarJerarquia('planta-ajena')

    expect(store.plantaNoPermitida).toBe(true)
    expect(store.sinPlantasConfiguradas).toBe(false)
    expect(store.error).toBeNull()

    // Una carga posterior que funciona limpia la marca.
    obtenerAreasMock.mockResolvedValue({ planta_id: 'p', superficie_total_m2: 0, areas: [] })
    obtenerNodosMock.mockResolvedValue({ planta_id: 'p', nombre_planta: 'P', nodos: [] })
    await store.cargarJerarquia('p')
    expect(store.plantaNoPermitida).toBe(false)
  })

  it('marca sinPlantasConfiguradas en true cuando el error contiene "No se encontraron plantas"', async () => {
    obtenerAreasMock.mockRejectedValue(new Error('No se encontraron plantas configuradas.'))
    obtenerNodosMock.mockResolvedValue({ planta_id: 'p', nombre_planta: 'P', nodos: [] })

    const store = useJerarquiaDispositivosStore()
    await store.cargarJerarquia()

    expect(store.sinPlantasConfiguradas).toBe(true)
    expect(store.error).toBeNull()
  })

  it('una respuesta tardía de una planta anterior no pisa la carga de la planta vigente', async () => {
    let resolverPlantaVieja: (v: {
      planta_id: string
      nombre_planta: string
      nodos: never[]
    }) => void = () => {}
    obtenerAreasMock.mockImplementation((plantaId) =>
      Promise.resolve({
        planta_id: plantaId ?? 'p',
        superficie_total_m2: 0,
        areas: [],
      }),
    )
    obtenerNodosMock.mockImplementation((plantaId) => {
      if (plantaId === 'planta-vieja') {
        return new Promise((resolve) => {
          resolverPlantaVieja = resolve
        })
      }
      return Promise.resolve({ planta_id: plantaId ?? 'p', nombre_planta: 'P', nodos: [] })
    })

    const store = useJerarquiaDispositivosStore()
    const cargaVieja = store.cargarJerarquia('planta-vieja')
    await store.cargarJerarquia('planta-nueva')
    expect(store.plantaId).toBe('planta-nueva')

    resolverPlantaVieja({ planta_id: 'planta-vieja', nombre_planta: 'Vieja', nodos: [] })
    await cargaVieja

    expect(store.plantaId).toBe('planta-nueva')
    expect(store.cargando).toBe(false)
  })

  it('dispositivosPorArea y dispositivosPorNodo filtran el catálogo real de dispositivos', () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [
      { ...dispositivoValido, id: 'd1', area_id: 'area-1', nodo_unifilar_id: 'nodo-1' },
      { ...dispositivoValido, id: 'd2', area_id: 'area-1', nodo_unifilar_id: null },
      { ...dispositivoValido, id: 'd3', area_id: null, nodo_unifilar_id: null },
    ]

    const store = useJerarquiaDispositivosStore()
    expect(store.dispositivosPorArea('area-1').map((d) => d.id)).toEqual(['d1', 'd2'])
    expect(store.dispositivosPorArea(null).map((d) => d.id)).toEqual(['d3'])
    expect(store.dispositivosPorNodo('area-1', 'nodo-1').map((d) => d.id)).toEqual(['d1'])
    expect(store.dispositivosPorNodo('area-1', null).map((d) => d.id)).toEqual(['d2'])
  })
})
