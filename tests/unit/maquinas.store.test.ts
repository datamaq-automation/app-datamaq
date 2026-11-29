import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ErrorMaquinaNoCreada, useMaquinasStore } from '@/features/maquinas/stores/maquinas'
import * as cargas from '@/core/services/cargasService'
import * as service from '@/core/services/maquinasService'
import type { Carga } from '@/core/types/cargas'
import type { Maquina } from '@/core/types/maquina'

vi.mock('@/core/services/maquinasService', () => ({
  listarMaquinas: vi.fn(),
  crearMaquina: vi.fn(),
  actualizarMaquina: vi.fn(),
  obtenerHistograma: vi.fn(),
}))

vi.mock('@/core/services/cargasService', () => ({
  listarCargasInferidas: vi.fn(),
  confirmarFirmaCarga: vi.fn(),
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

/** Carga con firma INFERIDA tal como la devuelve GET /api/v1/cargas (CargaResponseDTO). */
const cargaInferidaMock: Carga = {
  id: 'carga-1',
  dispositivo_id: 'dev-tgbt-arriba',
  nombre: 'Planta Alfa ~90.7 kW TGBT Arriba',
  categoria: 'FUERZA_MOTRIZ',
  naturaleza_electrica: 'MOTOR',
  patron_operacion: 'CICLICO_TERMOSTATICO',
  potencia_nominal_w: null,
  potencia_esperada_w: null,
  firma: {
    potencia_w: 90700,
    dispersion_w: 1200,
    potencia_reactiva_var: null,
    factor_potencia: null,
    duracion_encendido_s: null,
    duracion_encendido_mad_s: null,
    duracion_apagado_s: null,
    pico_arranque_w: null,
    origen: 'INFERIDA',
    muestras: 45,
    medida_en: null,
    es_resistiva: false,
    esta_completa: true,
  },
  esta_caracterizada: false,
  activa: true,
  creado_en: '2026-11-21T12:00:00Z',
  actualizado_en: '2026-11-21T12:00:00Z',
}

const cargaConfirmadaMock: Carga = {
  ...cargaInferidaMock,
  firma: { ...cargaInferidaMock.firma!, origen: 'CONFIRMADA' },
}

const maquinaCreadaMock: Maquina = {
  id: 'maq-nueva',
  dispositivo_id: 'dev-tgbt-arriba',
  nombre: 'Pulper N° 1',
  umbral_marcha_w: null,
  ventana_persistencia_lecturas: 2,
  ventana_persistencia_segundos: 60,
  esta_calibrada: false,
  creado_en: '2026-11-21T12:00:00Z',
  actualizado_en: '2026-11-21T12:00:00Z',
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

  it('lista las cargas con firma inferida pendiente', async () => {
    vi.mocked(cargas.listarCargasInferidas).mockResolvedValueOnce([cargaInferidaMock])
    const store = useMaquinasStore()

    await store.listarMaquinasInferidas()

    expect(store.maquinasInferidas).toEqual([cargaInferidaMock])
    expect(store.tieneMaquinasInferidas).toBe(true)
    expect(store.cargandoInferidas).toBe(false)
  })

  it('captura errores al listar las inferidas', async () => {
    vi.mocked(cargas.listarCargasInferidas).mockRejectedValueOnce(new Error('Fallo de red NILM'))
    const store = useMaquinasStore()

    await store.listarMaquinasInferidas()

    expect(store.maquinasInferidas).toEqual([])
    expect(store.error).toBe('Fallo de red NILM')
    expect(store.cargandoInferidas).toBe(false)
  })

  it('confirma la firma primero, luego crea la máquina y aplica el umbral', async () => {
    vi.mocked(cargas.confirmarFirmaCarga).mockResolvedValueOnce(cargaConfirmadaMock)
    vi.mocked(service.crearMaquina).mockResolvedValueOnce(maquinaCreadaMock)
    const confirmadaConUmbral: Maquina = {
      ...maquinaCreadaMock,
      umbral_marcha_w: 80000,
      esta_calibrada: true,
    }
    vi.mocked(service.actualizarMaquina).mockResolvedValueOnce(confirmadaConUmbral)

    const store = useMaquinasStore()
    store.maquinasInferidas = [cargaInferidaMock]

    const resultado = await store.confirmarMaquinaInferida('carga-1', {
      nombre: 'Pulper N° 1',
      umbral_marcha_w: 80000,
    })

    expect(resultado).toEqual(confirmadaConUmbral)
    expect(cargas.confirmarFirmaCarga).toHaveBeenCalledWith('carga-1', undefined)
    expect(service.crearMaquina).toHaveBeenCalledWith({
      nombre: 'Pulper N° 1',
      dispositivo_id: 'dev-tgbt-arriba',
    })
    expect(service.actualizarMaquina).toHaveBeenCalledWith('maq-nueva', {
      umbral_marcha_w: 80000,
    })
    // Orden: firma antes que máquina, máquina antes que umbral.
    const firma = vi.mocked(cargas.confirmarFirmaCarga).mock.invocationCallOrder[0]!
    const crear = vi.mocked(service.crearMaquina).mock.invocationCallOrder[0]!
    const umbral = vi.mocked(service.actualizarMaquina).mock.invocationCallOrder[0]!
    expect(firma).toBeLessThan(crear)
    expect(crear).toBeLessThan(umbral)
    expect(store.maquinasInferidas).toHaveLength(0)
    expect(store.maquinas).toContainEqual(confirmadaConUmbral)
  })

  it('sin umbral no hace el PATCH de la máquina', async () => {
    vi.mocked(cargas.confirmarFirmaCarga).mockResolvedValueOnce(cargaConfirmadaMock)
    vi.mocked(service.crearMaquina).mockResolvedValueOnce(maquinaCreadaMock)
    const store = useMaquinasStore()

    await store.confirmarMaquinaInferida('carga-1', { nombre: 'Pulper N° 1' })

    expect(service.actualizarMaquina).not.toHaveBeenCalled()
  })

  it('envía el ajuste de potencia y tolerancia a la confirmación de firma', async () => {
    vi.mocked(cargas.confirmarFirmaCarga).mockResolvedValueOnce(cargaConfirmadaMock)
    vi.mocked(service.crearMaquina).mockResolvedValueOnce(maquinaCreadaMock)
    const store = useMaquinasStore()

    await store.confirmarMaquinaInferida('carga-1', {
      nombre: 'Pulper N° 1',
      ajuste: { potencia_nominal_kw: 37, tolerancia_kw: 2.5 },
    })

    expect(cargas.confirmarFirmaCarga).toHaveBeenCalledWith('carga-1', {
      potencia_nominal_kw: 37,
      tolerancia_kw: 2.5,
    })
  })

  it('si la firma falla (409) no crea máquina y deja la carga pendiente', async () => {
    const error = Object.assign(new Error('La operación no se puede completar'), { status: 409 })
    vi.mocked(cargas.confirmarFirmaCarga).mockRejectedValueOnce(error)
    const store = useMaquinasStore()
    store.maquinasInferidas = [cargaInferidaMock]

    await expect(store.confirmarMaquinaInferida('carga-1', { nombre: 'Pulper N° 1' })).rejects.toBe(
      error,
    )

    expect(service.crearMaquina).not.toHaveBeenCalled()
    expect(store.maquinasInferidas).toEqual([cargaInferidaMock])
    expect(store.error).toBe('La operación no se puede completar')
    expect(store.guardando).toBe(false)
  })

  it('si la firma ya estaba confirmada (200 idempotente) sigue con la máquina', async () => {
    vi.mocked(cargas.confirmarFirmaCarga).mockResolvedValueOnce(cargaConfirmadaMock)
    vi.mocked(service.crearMaquina).mockResolvedValueOnce(maquinaCreadaMock)
    const store = useMaquinasStore()

    const maquina = await store.confirmarMaquinaInferida('carga-1', { nombre: 'Pulper N° 1' })

    expect(maquina).toEqual(maquinaCreadaMock)
  })

  it('si la firma se confirmó pero la máquina no se crea, lanza ErrorMaquinaNoCreada', async () => {
    vi.mocked(cargas.confirmarFirmaCarga).mockResolvedValueOnce(cargaConfirmadaMock)
    vi.mocked(service.crearMaquina).mockRejectedValueOnce(new Error('dispositivo ya asociado'))
    const store = useMaquinasStore()
    store.maquinasInferidas = [cargaInferidaMock]

    const intento = store.confirmarMaquinaInferida('carga-1', { nombre: 'Pulper N° 1' })

    await expect(intento).rejects.toBeInstanceOf(ErrorMaquinaNoCreada)
    // La firma ya no está pendiente: no vuelve a la lista.
    expect(store.maquinasInferidas).toHaveLength(0)
    expect(store.error).toContain('La firma quedó confirmada')
  })
})
