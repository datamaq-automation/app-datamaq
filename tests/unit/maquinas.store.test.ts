import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMaquinasStore } from '@/features/disponibilidad/stores/maquinas'
import * as service from '@/core/services/disponibilidadService'
import type { Maquina } from '@/core/types/maquina'

vi.mock('@/core/services/disponibilidadService', () => ({
  listarMaquinas: vi.fn(),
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
    expect(store.cargando).toBe(false)
    expect(store.guardando).toBe(false)
    expect(store.error).toBeNull()
    expect(store.tieneMaquinas).toBe(false)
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
})
