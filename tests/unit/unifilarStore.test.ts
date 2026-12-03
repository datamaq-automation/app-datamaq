import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/core/http/client'
import { obtenerNodosUnifilar, obtenerResumenNodo } from '@/core/services/telemetry'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'
import * as logger from '@/shared/utils/logger'
import { dispositivoValido } from '../fixtures'

vi.mock('@/core/services/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/telemetry')>()),
  obtenerNodosUnifilar: vi.fn(),
  obtenerResumenNodo: vi.fn(),
}))

describe('features/unifilar/stores/unifilar', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('inicializa sin topología configurada y sin nodo seleccionado', () => {
    const store = useUnifilarStore()
    expect(store.topologiaConfigurada).toBe(false)
    expect(store.modoVisualizacion).toBe('potencia')
    expect(store.nodoSeleccionadoId).toBeNull()
    expect(store.nodoSeleccionado).toBeNull()
  })

  it('permite cambiar el modo de visualización', () => {
    const store = useUnifilarStore()
    store.setModoVisualizacion('calidad')
    expect(store.modoVisualizacion).toBe('calidad')
    store.setModoVisualizacion('esquematico')
    expect(store.modoVisualizacion).toBe('esquematico')
  })

  it('inicializarConNodos activa topologiaConfigurada y calcula layout2D cuando hay nodos', async () => {
    const unifilarStore = useUnifilarStore()
    const nodosReales = [
      {
        id: 'acometida-1',
        parent_id: null,
        nombre: 'Acometida Real MT',
        tipo: 'acometida' as const,
        nivel_tension: 'MT' as const,
        device_id: null,
        es_virtual: true,
        orden: 0,
      },
      {
        id: 'trafo-1',
        parent_id: 'acometida-1',
        nombre: 'Trafo Real 1',
        tipo: 'transformador' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: true,
        orden: 1,
      },
    ]

    await unifilarStore.inicializarConNodos('planta-1', nodosReales, [])

    expect(unifilarStore.topologiaConfigurada).toBe(true)
    expect(unifilarStore.layout2D.nodos).toHaveLength(2)
    expect(unifilarStore.layout2D.enlaces).toHaveLength(1)
  })

  it('inicializarConNodos mantiene topologiaConfigurada en false si la lista de nodos está vacía', async () => {
    const unifilarStore = useUnifilarStore()
    await unifilarStore.inicializarConNodos('planta-1', [], [])

    expect(unifilarStore.topologiaConfigurada).toBe(false)
    expect(unifilarStore.layout2D.nodos).toHaveLength(0)
  })

  it('expone metadatos_placa e interruptor_cabecera en nodoSeleccionado', async () => {
    const unifilarStore = useUnifilarStore()
    const nodosReales = [
      {
        id: 'node-trafo-1',
        parent_id: null,
        nombre: 'Trafo Principal',
        tipo: 'transformador' as const,
        nivel_tension: 'BT' as const,
        device_id: null,
        es_virtual: true,
        es_pasante: true,
        orden: 1,
        metadatos_placa: {
          potencia_nominal_kva: 1000,
          relacion_tension_kv: '13.2 / 0.4 kV',
          vsc_porcentaje: 4,
          grupo_conexion: 'Dyn11',
        },
        interruptor_cabecera: {
          tag: 'Q0-USINA',
          tipo: 'ACB',
          in_a: 1600,
          icu_ka: 65,
          estado: 'cerrado',
        },
      },
    ]

    await unifilarStore.inicializarConNodos('planta-1', nodosReales, [])
    unifilarStore.seleccionarNodo('node-trafo-1')

    const detalle = unifilarStore.nodoSeleccionado
    expect(detalle).not.toBeNull()
    expect(detalle?.titulo).toBe('Trafo Principal')
    expect(detalle?.subtitulo).toContain('Pasante')

    const datos = detalle?.datos ?? []
    expect(datos.some((d) => d.etiqueta === 'Potencia Nominal' && d.valor === '1000 kVA')).toBe(
      true,
    )
    expect(
      datos.some((d) => d.etiqueta === 'Relación Tensión' && d.valor === '13.2 / 0.4 kV'),
    ).toBe(true)
    expect(
      datos.some((d) => d.etiqueta === 'Tensión Cortocircuito (Vsc)' && d.valor === '4%'),
    ).toBe(true)
    expect(datos.some((d) => d.etiqueta === 'Grupo Conexión' && d.valor === 'Dyn11')).toBe(true)
    expect(
      datos.some((d) => d.etiqueta === 'Interruptor Cabecera' && d.valor.includes('Q0-USINA')),
    ).toBe(true)
  })

  it('nodoSeleccionado retorna null al seleccionar un id inexistente', async () => {
    const unifilarStore = useUnifilarStore()
    await unifilarStore.inicializarConNodos('planta-1', [], [])
    await unifilarStore.seleccionarNodo('id-inexistente')

    expect(unifilarStore.nodoSeleccionado).toBeNull()
  })

  it('dispositivoActivo refleja la selección del store de dispositivos', () => {
    const dispStore = useDispositivosStore()
    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id

    const unifilarStore = useUnifilarStore()
    expect(unifilarStore.dispositivoActivo?.id).toBe(dispositivoValido.id)
  })

  it('un 404 pidiendo una planta concreta marca plantaNoPermitida (CU-6)', async () => {
    vi.mocked(obtenerNodosUnifilar).mockRejectedValueOnce(new ApiError('planta_no_encontrada', 404))
    const store = useUnifilarStore()

    await store.cargarTopologiaReal('planta-ajena')

    expect(store.plantaNoPermitida).toBe(true)
    expect(store.topologiaConfigurada).toBe(false)
  })

  it('un error sin planta pedida no marca plantaNoPermitida', async () => {
    vi.mocked(obtenerNodosUnifilar).mockRejectedValueOnce(new ApiError('Not Found', 404))
    const store = useUnifilarStore()

    await store.cargarTopologiaReal()

    expect(store.plantaNoPermitida).toBe(false)
  })

  it('registra logError y mantiene fallback seguro si falla obtenerResumenNodo', async () => {
    const spyLog = vi.spyOn(logger, 'logError').mockImplementation(() => {})
    vi.mocked(obtenerResumenNodo).mockRejectedValueOnce(new Error('Fallo red resumen'))
    const store = useUnifilarStore()
    await store.inicializarConNodos('planta-1', [], [])

    await store.seleccionarNodo('node-fallo')

    expect(store.resumenNodoSeleccionado).toBeNull()
    expect(store.cargandoResumen).toBe(false)
    expect(spyLog).toHaveBeenCalledWith(
      'unifilar:error_cargar_resumen_nodo',
      expect.objectContaining({
        plantaId: 'planta-1',
        nodoId: 'node-fallo',
        error: 'Fallo red resumen',
      }),
    )
    spyLog.mockRestore()
  })
})
