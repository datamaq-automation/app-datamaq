import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMaquinasStore } from '@/features/maquinas/stores/maquinas'
import * as service from '@/core/services/maquinasService'
import type { Maquina } from '@/core/types/maquina'

vi.mock('@/core/services/maquinasService', () => ({
  listarMaquinas: vi.fn(),
  listarMaquinasInferidas: vi.fn(),
  crearMaquina: vi.fn(),
  actualizarMaquina: vi.fn(),
  obtenerHistograma: vi.fn(),
}))

const maquinaMock: Maquina = {
  id: 'maq-1',
  dispositivo_id: 'dev-1',
  nombre: 'Formadora de Bolsas 1',
  umbral_marcha_w: null,
  ventana_persistencia_lecturas: 2,
  ventana_persistencia_segundos: 60,
  esta_calibrada: false,
  creado_en: '2026-08-17T12:00:00Z',
  actualizado_en: '2026-08-17T12:00:00Z',
}

describe('useMaquinasStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('inicia con estado por defecto', () => {
    const store = useMaquinasStore()
    expect(store.maquinas).toEqual([])
    expect(store.maquinasInferidas).toEqual([])
    expect(store.cargando).toBe(false)
    expect(store.cargandoInferidas).toBe(false)
    expect(store.guardando).toBe(false)
    expect(store.error).toBeNull()
    expect(store.tieneMaquinas).toBe(false)
    expect(store.tieneMaquinasInferidas).toBe(false)
  })

  it('lista máquinas exitosamente', async () => {
    vi.mocked(service.listarMaquinas).mockResolvedValueOnce([maquinaMock])
    const store = useMaquinasStore()

    await store.listarMaquinas()

    expect(store.maquinas).toEqual([maquinaMock])
    expect(store.tieneMaquinas).toBe(true)
    expect(store.cargando).toBe(false)
    expect(store.error).toBeNull()
  })

  it('captura errores al listar máquinas', async () => {
    vi.mocked(service.listarMaquinas).mockRejectedValueOnce(new Error('Fallo de red'))
    const store = useMaquinasStore()

    await store.listarMaquinas()

    expect(store.maquinas).toEqual([])
    expect(store.error).toBe('Fallo de red')
  })

  it('crea una máquina y la agrega a la lista', async () => {
    vi.mocked(service.crearMaquina).mockResolvedValueOnce(maquinaMock)
    const store = useMaquinasStore()

    const creada = await store.crearMaquina({ nombre: maquinaMock.nombre, dispositivo_id: 'dev-1' })

    expect(creada).toEqual(maquinaMock)
    expect(store.maquinas).toEqual([maquinaMock])
    expect(store.guardando).toBe(false)
  })

  it('propaga y registra el error al crear una máquina', async () => {
    vi.mocked(service.crearMaquina).mockRejectedValueOnce(new Error('dispositivo ya asociado'))
    const store = useMaquinasStore()

    await expect(store.crearMaquina({ nombre: 'X', dispositivo_id: 'dev-1' })).rejects.toThrow(
      'dispositivo ya asociado',
    )
    expect(store.error).toBe('dispositivo ya asociado')
  })

  it('actualiza una máquina existente en la lista', async () => {
    const actualizada: Maquina = { ...maquinaMock, umbral_marcha_w: 350, esta_calibrada: true }
    vi.mocked(service.actualizarMaquina).mockResolvedValueOnce(actualizada)
    const store = useMaquinasStore()
    store.maquinas = [maquinaMock]

    const resultado = await store.actualizarMaquina('maq-1', { umbral_marcha_w: 350 })

    expect(resultado).toEqual(actualizada)
    expect(store.maquinas[0]).toEqual(actualizada)
  })

  it('delega la obtención de histograma al servicio', async () => {
    const histograma = {
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 500,
      bordes_bins_w: [0, 100, 200],
      frecuencias: [10, 20],
      umbral_sugerido_w: 150,
    }
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce(histograma)
    const store = useMaquinasStore()

    const resultado = await store.obtenerHistograma('maq-1')

    expect(resultado).toEqual(histograma)
    expect(service.obtenerHistograma).toHaveBeenCalledWith('maq-1', undefined)
  })

  it('lista máquinas inferidas exitosamente', async () => {
    const inferidaMock = {
      id: 'inf-1',
      dispositivo_id: 'dev-tgbt-arriba',
      nombre: 'UPP ~90.7 kW TGBT Arriba',
      potencia_w: 90700,
      dispersion_w: 1200,
      origen: 'INFERIDA' as const,
      confianza: 'alta' as const,
      muestras: 45,
    }
    vi.mocked(service.listarMaquinasInferidas).mockResolvedValueOnce([inferidaMock])
    const store = useMaquinasStore()

    await store.listarMaquinasInferidas()

    expect(store.maquinasInferidas).toEqual([inferidaMock])
    expect(store.tieneMaquinasInferidas).toBe(true)
    expect(store.cargandoInferidas).toBe(false)
  })

  it('captura errores al listar máquinas inferidas', async () => {
    vi.mocked(service.listarMaquinasInferidas).mockRejectedValueOnce(new Error('Fallo de red NILM'))
    const store = useMaquinasStore()

    await store.listarMaquinasInferidas()

    expect(store.maquinasInferidas).toEqual([])
    expect(store.error).toBe('Fallo de red NILM')
    expect(store.cargandoInferidas).toBe(false)
  })

  it('confirma máquina inferida, la remueve de inferidas y la agrega al catálogo activo', async () => {
    const inferidaMock = {
      id: 'inf-1',
      dispositivo_id: 'dev-tgbt-arriba',
      nombre: 'UPP ~90.7 kW TGBT Arriba',
      potencia_w: 90700,
      dispersion_w: 1200,
      origen: 'INFERIDA' as const,
      confianza: 'alta' as const,
      muestras: 45,
    }
    const confirmada: Maquina = {
      id: 'inf-1',
      dispositivo_id: 'dev-tgbt-arriba',
      nombre: 'Pulper N° 1',
      umbral_marcha_w: 80000,
      ventana_persistencia_lecturas: 2,
      ventana_persistencia_segundos: 60,
      esta_calibrada: true,
      creado_en: '2026-11-21T12:00:00Z',
      actualizado_en: '2026-11-21T12:00:00Z',
    }
    vi.mocked(service.actualizarMaquina).mockResolvedValueOnce(confirmada)

    const store = useMaquinasStore()
    store.maquinasInferidas = [inferidaMock]

    const resultado = await store.confirmarMaquinaInferida('inf-1', {
      nombre: 'Pulper N° 1',
      umbral_marcha_w: 80000,
    })

    expect(resultado).toEqual(confirmada)
    expect(store.maquinasInferidas).toHaveLength(0)
    expect(store.maquinas).toContainEqual(confirmada)
    expect(service.actualizarMaquina).toHaveBeenCalledWith('inf-1', {
      nombre: 'Pulper N° 1',
      umbral_marcha_w: 80000,
    })
  })

  it('captura error si falla confirmar máquina inferida', async () => {
    vi.mocked(service.actualizarMaquina).mockRejectedValueOnce(new Error('Error al actualizar'))
    const store = useMaquinasStore()

    await expect(
      store.confirmarMaquinaInferida('inf-1', { nombre: 'Pulper N° 1' }),
    ).rejects.toThrow('Error al actualizar')
    expect(store.error).toBe('Error al actualizar')
  })
})
