import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/cargasService', () => ({
  listarCargas: vi.fn(),
  obtenerPresets: vi.fn(),
  inicializarPresets: vi.fn(),
  crearCarga: vi.fn(),
  actualizarCarga: vi.fn(),
  obtenerAtribucion: vi.fn(),
  analizarConsumo: vi.fn(),
  listarIntervalos: vi.fn(),
  corregirIntervalo: vi.fn(),
}))

import {
  actualizarCarga as actualizarCargaService,
  analizarConsumo as analizarConsumoService,
  corregirIntervalo as corregirIntervaloService,
  crearCarga as crearCargaService,
  inicializarPresets as inicializarPresetsService,
  listarCargas as listarCargasService,
  listarIntervalos as listarIntervalosService,
  obtenerAtribucion as obtenerAtribucionService,
} from '@/core/services/cargasService'
import { useCargasStore } from '@/features/analisis-cargas/stores/cargas'

const listarCargasMock = vi.mocked(listarCargasService)
const inicializarPresetsMock = vi.mocked(inicializarPresetsService)
const crearCargaMock = vi.mocked(crearCargaService)
const actualizarCargaMock = vi.mocked(actualizarCargaService)
const obtenerAtribucionMock = vi.mocked(obtenerAtribucionService)
const analizarConsumoMock = vi.mocked(analizarConsumoService)
const listarIntervalosMock = vi.mocked(listarIntervalosService)
const corregirIntervaloMock = vi.mocked(corregirIntervaloService)

describe('features/analisis-cargas/stores/cargas', () => {
  const fechaMock = '2026-09-06T12:00:00Z'

  const carga1 = {
    id: 'carga-1',
    dispositivo_id: 'dev-1',
    nombre: 'Heladera',
    categoria: 'REFRIGERACION' as const,
    naturaleza_electrica: 'MOTOR' as const,
    patron_operacion: 'CICLICO_TERMOSTATICO' as const,
    potencia_nominal_w: 150.0,
    potencia_esperada_w: 120.0,
    firma: null,
    esta_caracterizada: true,
    activa: true,
    creado_en: fechaMock,
    actualizado_en: fechaMock,
  }

  const carga2Inactiva = {
    ...carga1,
    id: 'carga-2',
    nombre: 'Caloventor',
    categoria: 'CLIMATIZACION' as const,
    naturaleza_electrica: 'RESISTIVA' as const,
    activa: false,
  }

  const atribucionMock = {
    dispositivo_id: 'dev-1',
    desde: '2026-08-30T00:00:00Z',
    hasta: '2026-09-06T00:00:00Z',
    energia_total_kwh: 100.0,
    energia_atribuida_kwh: 70.0,
    residual_kwh: 30.0,
    residual_porcentaje: 30.0,
    items: [
      {
        carga_id: 'carga-1',
        nombre: 'Heladera',
        energia_kwh: 70.0,
        porcentaje: 70.0,
        intervalos: 150,
        confianza_media: 0.9,
      },
    ],
    calidad_suficiente: true,
    advertencia: null,
  }

  const intervalo1 = {
    id: 1,
    dispositivo_id: 'dev-1',
    carga_id: null,
    inicio_at: '2026-09-06T08:00:00Z',
    fin_at: '2026-09-06T08:30:00Z',
    duracion_segundos: 1800.0,
    potencia_media_W: 130.0,
    delta_reactiva_VAR: 85.0,
    energia_kwh: 0.065,
    confianza: 0.85,
    origen: 'REGLA' as const,
    esta_atribuido: false,
    corregido_por_usuario_id: null,
    corregido_at: null,
    notas: 'Sugerido por regla: Heladera (85%)',
  }

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('estado inicial correcto', () => {
    const store = useCargasStore()
    expect(store.deviceId).toBeNull()
    expect(store.cargas).toEqual([])
    expect(store.atribucion).toBeNull()
    expect(store.intervalos).toEqual([])
    expect(store.diasAnalisis).toBe(7)
    expect(store.cargando).toBe(false)
    expect(store.tieneCargas).toBe(false)
    expect(store.cargasActivas).toEqual([])
  })

  it('cargarTodo obtiene cargas, atribucion e intervalos en paralelo', async () => {
    listarCargasMock.mockResolvedValue([carga1, carga2Inactiva])
    obtenerAtribucionMock.mockResolvedValue(atribucionMock)
    listarIntervalosMock.mockResolvedValue([intervalo1])

    const store = useCargasStore()
    await store.cargarTodo('dev-1', 7)

    expect(store.deviceId).toBe('dev-1')
    expect(store.cargas).toHaveLength(2)
    expect(store.cargasActivas).toHaveLength(1)
    expect(store.tieneCargas).toBe(true)
    expect(store.atribucion).toEqual(atribucionMock)
    expect(store.intervalos).toEqual([intervalo1])
    expect(store.porcentajeResidual).toBe(30.0)
    expect(store.error).toBeNull()
  })

  it('inicializarPresetsCatalogo actualiza lista de cargas', async () => {
    inicializarPresetsMock.mockResolvedValue([carga1])

    const store = useCargasStore()
    store.deviceId = 'dev-1'
    await store.inicializarPresetsCatalogo('dev-1')

    expect(inicializarPresetsMock).toHaveBeenCalledWith('dev-1')
    expect(store.cargas).toEqual([carga1])
  })

  it('crearCarga agrega nueva carga al catálogo', async () => {
    crearCargaMock.mockResolvedValue(carga1)

    const store = useCargasStore()
    store.deviceId = 'dev-1'
    const payload = {
      dispositivo_id: 'dev-1',
      nombre: 'Heladera',
      categoria: 'REFRIGERACION' as const,
      naturaleza_electrica: 'MOTOR' as const,
      potencia_nominal_w: 150.0,
    }
    const res = await store.crearCarga(payload)

    expect(crearCargaMock).toHaveBeenCalledWith(payload)
    expect(res).toEqual(carga1)
    expect(store.cargas).toContainEqual(carga1)
  })

  it('actualizarCarga modifica carga existente en el estado', async () => {
    const store = useCargasStore()
    store.cargas = [carga1]

    const actualizada = { ...carga1, nombre: 'Heladera LG' }
    actualizarCargaMock.mockResolvedValue(actualizada)

    const res = await store.actualizarCarga('carga-1', { nombre: 'Heladera LG' })
    expect(actualizarCargaMock).toHaveBeenCalledWith('carga-1', { nombre: 'Heladera LG' })
    expect(res).toEqual(actualizada)
    expect(store.cargas[0]?.nombre).toBe('Heladera LG')
  })

  it('ejecutarAnalisis corre batch y recarga atribución e intervalos', async () => {
    analizarConsumoMock.mockResolvedValue({
      dispositivo_id: 'dev-1',
      desde: '2026-08-30T00:00:00Z',
      hasta: '2026-09-06T00:00:00Z',
      cantidad_lecturas: 2000,
      umbral_escalon_W: 50.0,
      episodios_detectados: 10,
      intervalos_escritos: 10,
      atribuidos: 8,
      no_atribuidos: 2,
      cargas_con_firma: 1,
      advertencia_cadencia: null,
    })
    obtenerAtribucionMock.mockResolvedValue(atribucionMock)
    listarIntervalosMock.mockResolvedValue([intervalo1])

    const store = useCargasStore()
    store.deviceId = 'dev-1'
    await store.ejecutarAnalisis('dev-1', 7)

    expect(analizarConsumoMock).toHaveBeenCalledWith('dev-1', 7)
    expect(obtenerAtribucionMock).toHaveBeenCalledWith('dev-1', 7)
    expect(listarIntervalosMock).toHaveBeenCalledWith('dev-1', 7, true)
  })

  it('corregirIntervalo remueve el intervalo de los pendientes', async () => {
    const store = useCargasStore()
    store.intervalos = [intervalo1]

    const intervaloCorregido = {
      ...intervalo1,
      carga_id: 'carga-1',
      esta_atribuido: true,
    }
    corregirIntervaloMock.mockResolvedValue(intervaloCorregido)

    await store.corregirIntervalo(1, 'carga-1', 'Confirmado')

    expect(corregirIntervaloMock).toHaveBeenCalledWith(1, {
      carga_id: 'carga-1',
      notas: 'Confirmado',
    })
    // Al atribuirse a una carga, ya no es un intervalo "solo_no_atribuido"
    expect(store.intervalos).toHaveLength(0)
  })

  it('ejecutarAnalisis asigna mensaje legible ante error 403 / forbidden', async () => {
    const error403 = new Error('forbidden')
    ;(error403 as unknown as { status: number }).status = 403
    analizarConsumoMock.mockRejectedValue(error403)

    const store = useCargasStore()
    store.deviceId = 'dev-1'

    await expect(store.ejecutarAnalisis('dev-1', 7)).rejects.toThrow()
    expect(store.error).toBe('No posees permisos de operador para disparar un nuevo análisis.')
  })
})
