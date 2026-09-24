import type { LecturaInstantanea } from '@/core/types/telemetria'

/** Origen de una lectura instantánea en memoria: sólo para distinguir en el gráfico. */
export type OrigenLectura = 'historico' | 'vivo'
export type LecturaConOrigen = LecturaInstantanea & { origen?: OrigenLectura }

/**
 * Descarta lecturas más viejas que `horas` respecto de `ahora` (por defecto, Date.now()).
 */
export function podarPorVentana(
  lecturas: LecturaConOrigen[],
  horas: number,
  ahora?: number,
): LecturaConOrigen[] {
  if (lecturas.length === 0) return []
  const maxTs = Math.max(...lecturas.map((l) => new Date(l.registrado_en).getTime()))
  const ahoraEfectivo = ahora !== undefined ? ahora : maxTs
  const corteMs = ahoraEfectivo - horas * 3_600_000
  return lecturas.filter((l) => new Date(l.registrado_en).getTime() >= corteMs)
}

/**
 * Fusiona una nueva lectura en tiempo real con el conjunto de lecturas existentes:
 * - Evita duplicados según timestamp `registrado_en`.
 * - Marca la nueva lectura con origen `'vivo'`.
 * - Ordena cronológicamente.
 * - Poda lecturas fuera de la ventana horaria activa.
 */
export function fusionarLecturaEnVivo(
  lecturas: LecturaConOrigen[],
  nueva: LecturaInstantanea,
  ventanaHoras: number,
  ahora?: number,
): LecturaConOrigen[] {
  if (!Array.isArray(lecturas) || lecturas.length === 0) {
    return [{ ...nueva, origen: 'vivo' as const }]
  }

  const existe = lecturas.some((i) => i.registrado_en === nueva.registrado_en)
  if (existe) {
    return lecturas
  }

  const combinadas = [...lecturas, { ...nueva, origen: 'vivo' as const }].sort(
    (a, b) => new Date(a.registrado_en).getTime() - new Date(b.registrado_en).getTime(),
  )

  return podarPorVentana(combinadas, ventanaHoras, ahora)
}

/**
 * Número máximo de lecturas a solicitar al backend para cubrir el span completo de la ventana:
 * - 1h / 8h / 24h → 500 puntos.
 * - Semana (168h) → 1000 puntos.
 */
export function limiteInstantaneasParaVentana(horas: number): number {
  return horas >= 168 ? 1000 : 500
}

/**
 * Retorna la granularidad óptima en minutos, alineada a los bloques de facturación de la
 * distribuidora (00-14, 15-29, 30-44, 45-59 de cada hora):
 * - 1h          -> 5 min (12 puntos, detalle operativo)
 * - 8h          -> 15 min (32 puntos, consistente con facturación y con 24h)
 * - 24h         -> 15 min (96 puntos, alineado a los cortes de la distribuidora)
 * - 168h (7d)   -> 240 min / 4h (42 puntos, sin cambios)
 *
 * El bucketing (agruparTelemetriaPorBuckets) alinea por época Unix (floor sobre UTC), no sobre
 * offsets relativos a la ventana visible. Como Argentina (UTC-3) tiene un offset de horas enteras
 * y 15 min divide exactamente una hora, ese floor por época ya cae en los cortes :00/:15/:30/:45
 * tanto en UTC como en hora local: no hace falta lógica de alineación adicional.
 */
export function obtenerGranularidadMinutos(ventanaHoras: number): number {
  if (ventanaHoras <= 1) return 5
  if (ventanaHoras <= 8) return 15
  if (ventanaHoras <= 24) return 15
  return 240
}

/**
 * Agrupa y promedia lecturas de telemetría por buckets temporales según la ventana activa.
 */
export function agruparTelemetriaPorBuckets(
  lecturas: LecturaConOrigen[],
  ventanaHoras: number,
): LecturaConOrigen[] {
  if (!Array.isArray(lecturas) || lecturas.length === 0) return []

  const granMin = obtenerGranularidadMinutos(ventanaHoras)
  const bucketMs = granMin * 60 * 1000

  const bucketsMap = new Map<number, LecturaConOrigen[]>()

  for (const l of lecturas) {
    const ts = new Date(l.registrado_en).getTime()
    if (Number.isNaN(ts)) continue
    const bucketTs = Math.floor(ts / bucketMs) * bucketMs
    const lista = bucketsMap.get(bucketTs) ?? []
    lista.push(l)
    bucketsMap.set(bucketTs, lista)
  }

  const resultado: LecturaConOrigen[] = []

  const sortedBucketKeys = Array.from(bucketsMap.keys()).sort((a, b) => a - b)

  for (const bucketTs of sortedBucketKeys) {
    const items = bucketsMap.get(bucketTs)!
    if (items.length === 1 && items[0]) {
      resultado.push(items[0])
      continue
    }

    const base = items[0]!
    const n = items.length
    const hayVivo = items.some((i) => i.origen === 'vivo')

    const sumaP = items.reduce((acc, i) => acc + (i.potencia_activa_total_W ?? 0), 0)
    const sumaQ = items.reduce((acc, i) => acc + (i.potencia_reactiva_total_VAR ?? 0), 0)
    const sumaS = items.reduce((acc, i) => acc + (i.potencia_aparente_total_VA ?? 0), 0)

    const promedioP = sumaP / n
    const promedioQ = sumaQ / n
    const promedioS = sumaS / n

    const puntoAgrupado: LecturaConOrigen = {
      ...base,
      registrado_en: new Date(bucketTs).toISOString(),
      potencia_activa_total_W: Math.round(promedioP * 100) / 100,
      potencia_reactiva_total_VAR: Math.round(promedioQ * 100) / 100,
      potencia_aparente_total_VA: Math.round(promedioS * 100) / 100,
      origen: hayVivo ? 'vivo' : base.origen,
    }

    resultado.push(puntoAgrupado)
  }

  return resultado
}

export interface DiagnosticoAgrupacion {
  ventanaHoras: number
  granularidadMin: number
  entrada: number
  buckets: number
  bucketsConVarias: number
  maxPorBucket: number
  cadenciaMedianaMin: number | null
  huecoMaximoMin: number | null
  primeraLectura: string | null
  ultimaLectura: string | null
}

/**
 * Describe cómo se reparten las lecturas en los buckets de la ventana: sirve para explicar por
 * qué N lecturas terminan en M puntos en el gráfico (cadencia real, ráfagas, huecos).
 */
export function diagnosticarAgrupacion(
  lecturas: LecturaConOrigen[],
  ventanaHoras: number,
): DiagnosticoAgrupacion {
  const granularidadMin = obtenerGranularidadMinutos(ventanaHoras)
  const bucketMs = granularidadMin * 60 * 1000
  const instantes = lecturas
    .map((l) => new Date(l.registrado_en).getTime())
    .filter((ts) => !Number.isNaN(ts))
    .sort((a, b) => a - b)
  const conteoPorBucket = new Map<number, number>()
  for (const ts of instantes) {
    const clave = Math.floor(ts / bucketMs) * bucketMs
    conteoPorBucket.set(clave, (conteoPorBucket.get(clave) ?? 0) + 1)
  }
  const conteos = Array.from(conteoPorBucket.values())
  const deltasMin = instantes.slice(1).map((ts, i) => (ts - instantes[i]!) / 60000)
  const ordenados = [...deltasMin].sort((a, b) => a - b)
  return {
    ventanaHoras,
    granularidadMin,
    entrada: instantes.length,
    buckets: conteoPorBucket.size,
    bucketsConVarias: conteos.filter((n) => n > 1).length,
    maxPorBucket: conteos.length ? Math.max(...conteos) : 0,
    cadenciaMedianaMin: ordenados.length
      ? Math.round(ordenados[Math.floor(ordenados.length / 2)]! * 10) / 10
      : null,
    huecoMaximoMin: ordenados.length
      ? Math.round(ordenados[ordenados.length - 1]! * 10) / 10
      : null,
    primeraLectura: instantes.length ? new Date(instantes[0]!).toISOString() : null,
    ultimaLectura: instantes.length
      ? new Date(instantes[instantes.length - 1]!).toISOString()
      : null,
  }
}
