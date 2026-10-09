import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import {
  listarEnergiasAgregadasConCorte,
  listarInstantaneas,
  listarVentanaInstantaneas,
  obtenerUltimaTelemetria,
} from '@/core/services/telemetry'
import {
  limpiarCacheInstantaneas,
  podarPorVentana,
  useTelemetriaStore,
} from '@/features/telemetria/stores/telemetria'
import {
  analiticaValida,
  energiaAgregadaValida,
  lecturaInstantanea,
  telemetriaLatest,
} from '../fixtures'

vi.mock('@/core/services/telemetry', () => ({
  listarEnergiasAgregadasConCorte: vi.fn(),
  listarInstantaneas: vi.fn(),
  listarVentanaInstantaneas: vi.fn(),
  obtenerUltimaTelemetria: vi.fn(),
}))

const ultimaMock = vi.mocked(obtenerUltimaTelemetria)
const instantaneasMock = vi.mocked(listarInstantaneas)
const ventanaMock = vi.mocked(listarVentanaInstantaneas)

/** Respuesta del servicio de ventana (body + corte `X-Datos-Desde`). */
function ventana(
  items: (typeof lecturaInstantanea)[],
  datosDesde: Date | null = null,
  potenciaReferenciaW: number | null = null,
) {
  return { items, datosDesde, potenciaReferenciaW }
}
const energiasAgregadasMock = vi.mocked(listarEnergiasAgregadasConCorte)

describe('features/telemetria/stores/telemetria', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    limpiarCacheInstantaneas()
    ultimaMock.mockReset()
    instantaneasMock.mockReset()
    ventanaMock.mockReset()
    energiasAgregadasMock.mockReset()
  })

  it('carga última telemetría', async () => {
    ultimaMock.mockResolvedValue(telemetriaLatest)
    const store = useTelemetriaStore()
    await store.cargarUltima('dev-1')
    expect(store.ultima).toEqual(telemetriaLatest)
    expect(ultimaMock).toHaveBeenCalledWith('dev-1')
  })

  it('carga instantáneas con hours por defecto', async () => {
    ventanaMock.mockResolvedValue(ventana([lecturaInstantanea]))
    const store = useTelemetriaStore()
    await store.cargarInstantaneas('dev-1')
    expect(store.instantaneas).toEqual([{ ...lecturaInstantanea, origen: 'historico' }])
    expect(ventanaMock).toHaveBeenCalledWith('dev-1', 500, 24, null)
  })

  it('cargarInstantaneas fija la ventana horaria activa usada luego para podar mensajes en vivo', async () => {
    ventanaMock.mockResolvedValue(ventana([lecturaInstantanea]))
    const store = useTelemetriaStore()
    await store.cargarInstantaneas('dev-1', 168)
    expect(store.ventanaHorasActiva).toBe(168)
    expect(store.instantaneas[0]?.origen).toBe('historico')
  })

  it('cargarInstantaneas con 0.25h fija la ventana activa a 0.25 y poda datos fuera de los 15 minutos', async () => {
    const lVieja = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T11:00:00Z', // 1h atrás
    }
    const lReciente = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T11:50:00Z', // 10 min atrás respecto a 12:00
    }
    ventanaMock.mockResolvedValue(ventana([lVieja, lReciente]))
    const store = useTelemetriaStore()
    await store.cargarInstantaneas('dev-1', 0.25)

    expect(store.ventanaHorasActiva).toBe(0.25)
    expect(ventanaMock).toHaveBeenCalledWith('dev-1', 500, 0.25, null)
    expect(store.instantaneas).toHaveLength(1)
    expect(store.instantaneas[0]?.registrado_en).toBe('2026-08-17T11:50:00Z')
  })

  it('cargarInstantaneas con 1h poda lecturas más viejas que 1 hora si el backend devuelve un rango mayor', async () => {
    const l1h50m = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T10:10:00Z',
    }
    const l30m = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T11:30:00Z',
    }
    const lReciente = {
      ...lecturaInstantanea,
      registrado_en: '2026-08-17T12:00:00Z',
    }
    ventanaMock.mockResolvedValue(ventana([l1h50m, l30m, lReciente]))
    const store = useTelemetriaStore()
    await store.cargarInstantaneas('dev-1', 1)

    expect(store.ventanaHorasActiva).toBe(1)
    expect(store.instantaneas).toHaveLength(2)
    expect(store.instantaneas.map((i) => i.registrado_en)).toEqual([
      '2026-08-17T11:30:00Z',
      '2026-08-17T12:00:00Z',
    ])
  })

  it('cargarInstantaneas aprovecha la caché en memoria para llamadas sucesivas al mismo rango dentro de 30s', async () => {
    ventanaMock.mockResolvedValue(ventana([lecturaInstantanea]))
    const store = useTelemetriaStore()
    await store.cargarInstantaneas('dev-1', 24)
    expect(ventanaMock).toHaveBeenCalledTimes(1)

    // Segunda llamada inmediata al mismo rango: no debe ir a red
    await store.cargarInstantaneas('dev-1', 24)
    expect(ventanaMock).toHaveBeenCalledTimes(1)
    expect(store.instantaneas).toHaveLength(1)
  })

  it('una solicitud vieja que resuelve tarde no pisa el resultado de una solicitud más nueva', async () => {
    type Ventana = ReturnType<typeof ventana>
    let resolverVieja!: (v: Ventana) => void
    let resolverNueva!: (v: Ventana) => void
    const promesaVieja = new Promise<Ventana>((r) => {
      resolverVieja = r
    })
    const promesaNueva = new Promise<Ventana>((r) => {
      resolverNueva = r
    })
    ventanaMock.mockReturnValueOnce(promesaVieja).mockReturnValueOnce(promesaNueva)

    const store = useTelemetriaStore()
    const lecturaNueva = { ...lecturaInstantanea, potencia_activa_total_W: 999 }

    // El usuario pide 2h y, antes de que resuelva, pide 168h (clic rápido entre botones).
    const cargaVieja = store.cargarInstantaneas('dev-1', 2)
    const cargaNueva = store.cargarInstantaneas('dev-1', 168)

    // La solicitud más nueva (168h) resuelve primero...
    resolverNueva(ventana([lecturaNueva]))
    await cargaNueva
    // ...pero la vieja (2h) resuelve después: no debe pisar el resultado ya asentado.
    resolverVieja(ventana([lecturaInstantanea]))
    await cargaVieja

    expect(store.ventanaHorasActiva).toBe(168)
    expect(store.instantaneas).toEqual([{ ...lecturaNueva, origen: 'historico' }])
  })

  it('cargarInstantaneas con hasta pide esa ventana, fija el modo histórico y guarda datosDesde', async () => {
    const hasta = new Date('2026-08-17T08:00:00Z')
    const datosDesde = new Date('2026-08-01T00:00:00Z')
    const dentro = { ...lecturaInstantanea, registrado_en: '2026-08-17T07:00:00Z' }
    const fuera = { ...lecturaInstantanea, registrado_en: '2026-08-16T20:00:00Z' }
    ventanaMock.mockResolvedValue(ventana([fuera, dentro], datosDesde))
    const store = useTelemetriaStore()
    await store.cargarInstantaneas('dev-1', 8, false, hasta)

    expect(ventanaMock).toHaveBeenCalledWith('dev-1', 500, 8, hasta)
    expect(store.hastaActiva).toEqual(hasta)
    expect(store.modoHistorico).toBe(true)
    expect(store.datosDesdeInstantaneas).toEqual(datosDesde)
    // La poda se ancla en `hasta`, no en la lectura más reciente.
    expect(store.instantaneas.map((l) => l.registrado_en)).toEqual(['2026-08-17T07:00:00Z'])
  })

  it('la caché distingue la ventana en vivo de una histórica del mismo ancho', async () => {
    ventanaMock.mockResolvedValue(ventana([lecturaInstantanea], new Date('2026-08-01T00:00:00Z')))
    const store = useTelemetriaStore()
    await store.cargarInstantaneas('dev-1', 24)
    await store.cargarInstantaneas('dev-1', 24, false, new Date('2026-08-16T12:00:00Z'))
    expect(ventanaMock).toHaveBeenCalledTimes(2)

    // Volver a vivo desde la caché restaura también su datosDesde y sale del modo histórico.
    await store.cargarInstantaneas('dev-1', 24)
    expect(ventanaMock).toHaveBeenCalledTimes(2)
    expect(store.hastaActiva).toBeNull()
    expect(store.modoHistorico).toBe(false)
    expect(store.datosDesdeInstantaneas).toEqual(new Date('2026-08-01T00:00:00Z'))
  })

  it('cargarInstantaneas guarda la potencia de referencia y la restaura desde la caché (T6)', async () => {
    ventanaMock.mockResolvedValue(ventana([lecturaInstantanea], null, 8000))
    const store = useTelemetriaStore()
    await store.cargarInstantaneas('dev-1', 24)
    expect(store.potenciaReferenciaInstantaneas).toBe(8000)
    await store.cargarInstantaneas('dev-1', 24, false, new Date('2026-08-16T12:00:00Z'))
    ventanaMock.mockResolvedValue(ventana([lecturaInstantanea], null, null))
    await store.cargarInstantaneas('dev-2', 24)
    expect(store.potenciaReferenciaInstantaneas).toBeNull()
    // Volver al primer dispositivo en vivo sale de la caché y restaura su referencia.
    await store.cargarInstantaneas('dev-1', 24)
    expect(ventanaMock).toHaveBeenCalledTimes(3)
    expect(store.potenciaReferenciaInstantaneas).toBe(8000)
  })

  it('carga instantáneas del histograma con hours por defecto (168h) y limit máximo, sin etiquetar origen', async () => {
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    const store = useTelemetriaStore()
    await store.cargarInstantaneasHistograma('dev-1')
    expect(store.instantaneasHistograma).toEqual([lecturaInstantanea])
    expect(instantaneasMock).toHaveBeenCalledWith('dev-1', 1000, 168)
  })

  it('cargarInstantaneasHistograma respeta un hours explícito', async () => {
    instantaneasMock.mockResolvedValue([lecturaInstantanea])
    const store = useTelemetriaStore()
    await store.cargarInstantaneasHistograma('dev-1', 24)
    expect(instantaneasMock).toHaveBeenCalledWith('dev-1', 1000, 24)
  })

  it('carga energías agregadas con granularidad day por defecto', async () => {
    energiasAgregadasMock.mockResolvedValue({ items: [energiaAgregadaValida], datosDesde: null })
    const store = useTelemetriaStore()
    await store.cargarEnergiasAgregadas('dev-1')
    expect(store.energiasAgregadas).toEqual([energiaAgregadaValida])
    expect(energiasAgregadasMock).toHaveBeenCalledWith('dev-1', 'day', undefined, undefined)
  })

  it('carga energías agregadas con granularidad month y days', async () => {
    energiasAgregadasMock.mockResolvedValue({ items: [energiaAgregadaValida], datosDesde: null })
    const store = useTelemetriaStore()
    await store.cargarEnergiasAgregadas('dev-1', 'month', 365, 'America/Argentina/Buenos_Aires')
    expect(store.energiasAgregadas).toEqual([energiaAgregadaValida])
    expect(energiasAgregadasMock).toHaveBeenCalledWith(
      'dev-1',
      'month',
      365,
      'America/Argentina/Buenos_Aires',
    )
  })

  it('aplica mensaje en vivo actualizando ultima', () => {
    const store = useTelemetriaStore()
    store.aplicarMensajeEnVivo(lecturaInstantanea)
    expect(store.ultima?.instantanea).toEqual(lecturaInstantanea)
    expect(store.ultima?.device_id).toBe(lecturaInstantanea.dispositivo_id)
  })

  it('conserva la analítica previa si la lectura en vivo llega sin el bloque (transporte legacy)', () => {
    const store = useTelemetriaStore()
    store.ultima = {
      device_id: lecturaInstantanea.dispositivo_id,
      instantanea: { ...lecturaInstantanea, analitica: analiticaValida },
      energia: null,
      analitica: analiticaValida,
    }

    // La vía de fallback del WS no transporta `analitica`: la clave llega ausente.
    store.aplicarMensajeEnVivo({ ...lecturaInstantanea, potencia_activa_total_W: 900 })

    expect(store.ultima?.analitica).toEqual(analiticaValida)
    expect(store.ultima?.instantanea?.analitica).toEqual(analiticaValida)
  })

  it('respeta la abstención explícita del backend cuando la analítica llega en null', () => {
    const store = useTelemetriaStore()
    store.ultima = {
      device_id: lecturaInstantanea.dispositivo_id,
      instantanea: { ...lecturaInstantanea, analitica: analiticaValida },
      energia: null,
      analitica: analiticaValida,
    }

    store.aplicarMensajeEnVivo({ ...lecturaInstantanea, analitica: null })

    expect(store.ultima?.analitica).toBeNull()
    expect(store.ultima?.instantanea?.analitica).toBeNull()
  })

  it('propaga la analítica de la propia lectura en vivo cuando viene incluida', () => {
    const store = useTelemetriaStore()
    store.aplicarMensajeEnVivo({ ...lecturaInstantanea, analitica: analiticaValida })

    expect(store.ultima?.analitica).toEqual(analiticaValida)
  })

  it('al aplicar mensaje en vivo anexa la lectura a instantaneas si la lista ya contenía datos', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-17T12:05:00Z'))
    try {
      const store = useTelemetriaStore()
      const lecturaPrevia = { ...lecturaInstantanea, registrado_en: '2026-08-17T11:55:00Z' }
      const lecturaNueva = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T12:00:00Z',
        potencia_activa_total_W: 999,
      }
      store.instantaneas = [lecturaPrevia]

      store.aplicarMensajeEnVivo(lecturaNueva)

      expect(store.ultima?.instantanea).toEqual(lecturaNueva)
      expect(store.instantaneas).toHaveLength(2)
      expect(store.instantaneas[1]).toEqual({ ...lecturaNueva, origen: 'vivo' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('no duplica lecturas en instantaneas si la lectura en vivo tiene la misma marca temporal', () => {
    const store = useTelemetriaStore()
    store.instantaneas = [lecturaInstantanea]

    store.aplicarMensajeEnVivo(lecturaInstantanea)

    expect(store.instantaneas).toHaveLength(1)
  })

  it('mantiene instantaneas ordenadas cronológicamente si llega una lectura fuera de orden', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-17T12:05:00Z'))
    try {
      const store = useTelemetriaStore()
      const lectura1 = { ...lecturaInstantanea, registrado_en: '2026-08-17T11:50:00Z' }
      const lectura3 = { ...lecturaInstantanea, registrado_en: '2026-08-17T12:00:00Z' }
      const lectura2 = { ...lecturaInstantanea, registrado_en: '2026-08-17T11:55:00Z' }
      store.instantaneas = [lectura1, lectura3]

      store.aplicarMensajeEnVivo(lectura2)

      expect(store.instantaneas.map((l) => l.registrado_en)).toEqual([
        '2026-08-17T11:50:00Z',
        '2026-08-17T11:55:00Z',
        '2026-08-17T12:00:00Z',
      ])
    } finally {
      vi.useRealTimers()
    }
  })

  it('poda instantaneas más viejas que la ventana horaria activa al aplicar un mensaje en vivo', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-17T12:00:00Z'))
    try {
      const store = useTelemetriaStore()
      store.ventanaHorasActiva = 2
      const lecturaVieja = { ...lecturaInstantanea, registrado_en: '2026-08-17T09:00:00Z' } // hace 3h
      const lecturaReciente = { ...lecturaInstantanea, registrado_en: '2026-08-17T11:00:00Z' } // hace 1h
      store.instantaneas = [lecturaVieja, lecturaReciente]

      const lecturaNueva = { ...lecturaInstantanea, registrado_en: '2026-08-17T12:00:00Z' }
      store.aplicarMensajeEnVivo(lecturaNueva)

      expect(store.instantaneas.map((l) => l.registrado_en)).toEqual([
        '2026-08-17T11:00:00Z',
        '2026-08-17T12:00:00Z',
      ])
    } finally {
      vi.useRealTimers()
    }
  })

  it('en modo histórico, un mensaje en vivo actualiza la última lectura pero no entra al gráfico (D5)', () => {
    const store = useTelemetriaStore()
    const lecturaHistorica = { ...lecturaInstantanea, registrado_en: '2026-08-10T07:00:00Z' }
    store.instantaneas = [lecturaHistorica]
    store.hastaActiva = new Date('2026-08-10T08:00:00Z')

    const lecturaNueva = { ...lecturaInstantanea, registrado_en: '2026-08-17T12:00:00Z' }
    store.aplicarMensajeEnVivo(lecturaNueva)

    expect(store.ultima?.instantanea?.registrado_en).toBe('2026-08-17T12:00:00Z')
    expect(store.instantaneas).toEqual([lecturaHistorica])
  })

  it('no poda agresivamente con ventana de Semana (168h)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-17T12:00:00Z'))
    try {
      const store = useTelemetriaStore()
      store.ventanaHorasActiva = 168
      const lecturaDe5DiasAtras = { ...lecturaInstantanea, registrado_en: '2026-08-12T12:00:00Z' }
      store.instantaneas = [lecturaDe5DiasAtras]

      const lecturaNueva = { ...lecturaInstantanea, registrado_en: '2026-08-17T12:00:00Z' }
      store.aplicarMensajeEnVivo(lecturaNueva)

      expect(store.instantaneas).toHaveLength(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('fija estado de conexión y evalúa getters reactivos', () => {
    const store = useTelemetriaStore()
    expect(store.estadoConexion).toBe('desconectado')
    expect(store.desconectado).toBe(true)
    expect(store.conectando).toBe(false)
    expect(store.conectado).toBe(false)

    store.fijarEstadoConexion('conectando')
    expect(store.estadoConexion).toBe('conectando')
    expect(store.conectando).toBe(true)
    expect(store.conectado).toBe(false)

    store.fijarEstadoConexion('conectado')
    expect(store.estadoConexion).toBe('conectado')
    expect(store.conectado).toBe(true)
    expect(store.conectando).toBe(false)

    store.fijarEstadoConexion('desconectado')
    expect(store.estadoConexion).toBe('desconectado')
    expect(store.conectado).toBe(false)
  })

  it('captura rechazos no-Error en las cuatro cargas', async () => {
    ultimaMock.mockRejectedValue('plano')
    instantaneasMock.mockRejectedValue('plano')
    ventanaMock.mockRejectedValue('plano')
    energiasAgregadasMock.mockRejectedValue('plano')
    const store = useTelemetriaStore()
    await store.cargarUltima('dev-1')
    expect(store.errorUltima).toBe('Error al cargar telemetría')
    await store.cargarInstantaneas('dev-1')
    expect(store.errorInstantaneas).toBe('Error al cargar histórico de potencia')
    await store.cargarInstantaneasHistograma('dev-1')
    expect(store.errorHistograma).toBe('Error al cargar distribución de consumo')
    await store.cargarEnergiasAgregadas('dev-1')
    expect(store.errorEnergias).toBe('Error al cargar histórico de energía')
  })

  it('deriva error como la primera falla per-recurso activa (orden ultima > instantaneas > historograma > energias)', async () => {
    const store = useTelemetriaStore()
    expect(store.error).toBeNull()

    energiasAgregadasMock.mockRejectedValue(new Error('Fallo energías'))
    await store.cargarEnergiasAgregadas('dev-1')
    expect(store.error).toBe('Fallo energías')

    ultimaMock.mockRejectedValue(new Error('Fallo última'))
    await store.cargarUltima('dev-1')
    expect(store.error).toBe('Fallo última')

    ultimaMock.mockResolvedValue(telemetriaLatest)
    await store.cargarUltima('dev-1')
    expect(store.errorUltima).toBeNull()
    expect(store.error).toBe('Fallo energías')
  })

  it('mantiene flags granulares de carga y error por recurso', async () => {
    ultimaMock.mockRejectedValue(new Error('Fallo última'))
    ventanaMock.mockResolvedValue(ventana([lecturaInstantanea]))
    const store = useTelemetriaStore()

    expect(store.cargandoUltima).toBe(false)
    expect(store.cargandoInstantaneas).toBe(false)
    expect(store.cargando).toBe(false)

    await store.cargarUltima('dev-1')
    expect(store.errorUltima).toBe('Fallo última')
    expect(store.errorInstantaneas).toBeNull()

    await store.cargarInstantaneas('dev-1')
    expect(store.errorInstantaneas).toBeNull()
  })
})

describe('features/telemetria/stores/telemetria: podarPorVentana', () => {
  const ahoraMs = new Date('2026-08-17T12:00:00Z').getTime()

  it('descarta lecturas más viejas que la ventana horaria dada', () => {
    const vieja = { ...lecturaInstantanea, registrado_en: '2026-08-17T09:00:00Z' } // hace 3h
    const reciente = { ...lecturaInstantanea, registrado_en: '2026-08-17T11:30:00Z' } // hace 30min

    const resultado = podarPorVentana([vieja, reciente], 2, ahoraMs)

    expect(resultado).toEqual([reciente])
  })

  it('conserva una lectura exactamente en el borde de la ventana', () => {
    const enElBorde = { ...lecturaInstantanea, registrado_en: '2026-08-17T10:00:00Z' } // hace 2h

    const resultado = podarPorVentana([enElBorde], 2, ahoraMs)

    expect(resultado).toEqual([enElBorde])
  })

  it('devuelve lista vacía si todas las lecturas son más viejas que la ventana', () => {
    const vieja = { ...lecturaInstantanea, registrado_en: '2026-08-10T12:00:00Z' }

    expect(podarPorVentana([vieja], 24, ahoraMs)).toEqual([])
  })
})

describe('features/telemetria/stores/telemetria: instantaneasAgrupadas', () => {
  it('agrupa lecturas según la ventanaHorasActiva (ej. 8 horas -> 15 min buckets)', () => {
    const store = useTelemetriaStore()
    const tFinal = new Date('2026-09-11T02:26:42Z').getTime()
    const tInicio = tFinal - 480 * 60 * 1000 // 8 horas
    const lecturas: typeof store.instantaneas = []
    for (let i = 0; i < 150; i++) {
      const ts = tInicio + (i / 149) * (tFinal - tInicio)
      lecturas.push({
        ...lecturaInstantanea,
        registrado_en: new Date(ts).toISOString(),
        origen: 'historico',
      })
    }
    store.instantaneas = lecturas
    store.ventanaHorasActiva = 8

    const agrupadas = store.instantaneasAgrupadas
    expect(agrupadas.length).toBeGreaterThanOrEqual(30)
    expect(agrupadas.length).toBeLessThanOrEqual(33)
  })
})
