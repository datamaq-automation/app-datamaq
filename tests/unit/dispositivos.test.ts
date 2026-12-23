import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { actualizarDispositivo, listarDispositivos, listarPlantas } from '@/core/services/telemetry'
import { esUuid, useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { dispositivoValido, plantaValida } from '../fixtures'

vi.mock('@/core/services/telemetry', () => ({
  listarDispositivos: vi.fn(),
  listarPlantas: vi.fn(),
  actualizarDispositivo: vi.fn(),
  calibrarDispositivo: vi.fn(),
}))

const listarMock = vi.mocked(listarDispositivos)
const plantasMock = vi.mocked(listarPlantas)
const actualizarMock = vi.mocked(actualizarDispositivo)

describe('features/telemetria/stores/dispositivos', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    listarMock.mockReset()
    plantasMock.mockReset()
  })

  it('carga catálogo y selecciona el primero', async () => {
    listarMock.mockResolvedValue([dispositivoValido])
    const store = useDispositivosStore()
    await store.cargarCatalogo()
    expect(store.catalogo).toEqual([dispositivoValido])
    expect(store.seleccionadoId).toBe('dev-1')
    expect(store.seleccionado?.id).toBe('dev-1')
  })

  it('captura error y no rompe estado', async () => {
    listarMock.mockRejectedValue(new Error('fallo'))
    const store = useDispositivosStore()
    await store.cargarCatalogo()
    expect(store.error).toBe('fallo')
    expect(store.catalogo).toEqual([])
    expect(store.cargando).toBe(false)
  })

  it('seleccionar cambia el id', () => {
    const store = useDispositivosStore()
    store.seleccionar('otro')
    expect(store.seleccionadoId).toBe('otro')
    expect(store.seleccionado).toBeNull()
  })

  it('no sobrescribe selección existente al recargar', async () => {
    listarMock.mockResolvedValue([dispositivoValido])
    const store = useDispositivosStore()
    store.seleccionar('dev-1')
    await store.cargarCatalogo()
    expect(store.seleccionadoId).toBe('dev-1')
  })

  it('deja seleccionadoId nulo con catálogo vacío', async () => {
    listarMock.mockResolvedValue([])
    const store = useDispositivosStore()
    await store.cargarCatalogo()
    expect(store.seleccionadoId).toBeNull()
  })

  it('resetea seleccionadoId a null si el nuevo catálogo viene vacío aunque hubiera una selección previa', async () => {
    listarMock.mockResolvedValue([])
    const store = useDispositivosStore()
    store.seleccionar('dev-anterior')
    await store.cargarCatalogo()
    expect(store.seleccionadoId).toBeNull()
  })

  it('actualiza seleccionadoId al primer dispositivo si el previo no existe en el nuevo catálogo', async () => {
    listarMock.mockResolvedValue([
      { ...dispositivoValido, id: 'dev-nuevo-1' },
      { ...dispositivoValido, id: 'dev-nuevo-2' },
    ])
    const store = useDispositivosStore()
    store.seleccionar('dev-viejo-inexistente')
    await store.cargarCatalogo()
    expect(store.seleccionadoId).toBe('dev-nuevo-1')
  })

  it('deselecciona el dispositivo si coincide con el id inválido reportado', () => {
    const store = useDispositivosStore()
    store.seleccionar('dev-invalido')
    store.deseleccionarSiInvalido('dev-invalido')
    expect(store.seleccionadoId).toBeNull()
  })

  it('no deselecciona si el id inválido reportado no coincide con el seleccionado', () => {
    const store = useDispositivosStore()
    store.seleccionar('dev-valido')
    store.deseleccionarSiInvalido('otro-dev')
    expect(store.seleccionadoId).toBe('dev-valido')
  })

  it('captura rechazo no-Error', async () => {
    listarMock.mockRejectedValue('fallo plano')
    const store = useDispositivosStore()
    await store.cargarCatalogo()
    expect(store.error).toBe('Error al cargar dispositivos')
  })

  it('cargarPlantas carga el catálogo de plantas', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    const store = useDispositivosStore()
    await store.cargarPlantas('org-1')
    expect(plantasMock).toHaveBeenCalledWith('org-1')
    expect(store.plantas).toEqual([plantaValida])
    expect(store.error).toBeNull()
  })

  it('cargarPlantas captura error y no rompe estado', async () => {
    plantasMock.mockRejectedValue(new Error('fallo'))
    const store = useDispositivosStore()
    await store.cargarPlantas()
    expect(store.error).toBe('fallo')
    expect(store.plantas).toEqual([])
    expect(store.cargando).toBe(false)
  })

  it('plantasCargadas pasa a true tras cargar plantas, con éxito o con error (T7)', async () => {
    const store = useDispositivosStore()
    expect(store.plantasCargadas).toBe(false)
    plantasMock.mockResolvedValue([plantaValida])
    await store.cargarPlantas()
    expect(store.plantasCargadas).toBe(true)

    const otro = useDispositivosStore()
    otro.$reset()
    plantasMock.mockRejectedValue(new Error('fallo'))
    await otro.cargarPlantas()
    expect(otro.plantasCargadas).toBe(true)
  })

  it('cargarPlantas captura rechazo no-Error', async () => {
    plantasMock.mockRejectedValue('fallo plano')
    const store = useDispositivosStore()
    await store.cargarPlantas()
    expect(store.error).toBe('Error al cargar plantas')
  })

  it('actualizarConfiguracion actualiza el catalogo con la respuesta del servicio', async () => {
    const store = useDispositivosStore()
    store.catalogo = [dispositivoValido]
    const actualizado = { ...dispositivoValido, nombre: 'Nombre Editado' }
    actualizarMock.mockResolvedValue(actualizado)

    await store.actualizarConfiguracion('dev-1', { nombre: 'Nombre Editado' })
    expect(actualizarMock).toHaveBeenCalledWith('dev-1', { nombre: 'Nombre Editado' })
    expect(store.catalogo[0]?.nombre).toBe('Nombre Editado')
  })

  it('actualizarConfiguracion conserva la calibración: esa respuesta no trae la guardada', async () => {
    const store = useDispositivosStore()
    store.catalogo = [{ ...dispositivoValido, invertido: true, orden_fases: ['R', 'T', 'S'] }]
    actualizarMock.mockResolvedValue({ ...dispositivoValido, invertido: false, orden_fases: null })

    await store.actualizarConfiguracion('dev-1', { nombre: 'Otro' })
    expect(store.catalogo[0]).toMatchObject({ invertido: true, orden_fases: ['R', 'T', 'S'] })
  })

  it('actualizarConfiguracion avisa si el servicio falla y no simula el cambio', async () => {
    const store = useDispositivosStore()
    store.catalogo = [dispositivoValido]
    actualizarMock.mockRejectedValue(new Error('Network error'))

    await expect(store.actualizarConfiguracion('dev-1', { nombre: 'Otro' })).rejects.toThrow(
      'Network error',
    )
    expect(store.catalogo[0]?.nombre).toBe(dispositivoValido.nombre)
    expect(store.cargando).toBe(false)
  })

  describe('esUuid (slugs-legibles-en-url T3)', () => {
    it('reconoce un UUID', () => {
      expect(esUuid('00000000-0000-4000-8000-0000000000d6')).toBe(true)
    })

    it('rechaza un slug', () => {
      expect(esUuid('planta-alfa-norte')).toBe(false)
      expect(esUuid('planta-1')).toBe(false)
    })
  })

  describe('plantaPorSlugOId (slugs-legibles-en-url T1/T2/T4/T7)', () => {
    it('resuelve por slug', () => {
      const store = useDispositivosStore()
      store.plantas = [plantaValida]
      expect(store.plantaPorSlugOId('planta-cordoba')).toEqual(plantaValida)
    })

    it('resuelve por UUID', () => {
      const store = useDispositivosStore()
      const plantaUuid = { ...plantaValida, id: '00000000-0000-4000-8000-0000000000d6' }
      store.plantas = [plantaUuid]
      expect(store.plantaPorSlugOId('00000000-0000-4000-8000-0000000000d6')).toEqual(plantaUuid)
    })

    it('devuelve null si no encuentra coincidencia', () => {
      const store = useDispositivosStore()
      store.plantas = [plantaValida]
      expect(store.plantaPorSlugOId('no-existe')).toBeNull()
    })

    it('con slugs colisionados entre organizaciones, resuelve a la primera sin lanzar', () => {
      const store = useDispositivosStore()
      const otraOrg = { ...plantaValida, id: 'planta-2', organizacion_id: 'org-2' }
      store.plantas = [plantaValida, otraOrg]
      expect(store.plantaPorSlugOId('planta-cordoba')).toEqual(plantaValida)
    })
  })
})
