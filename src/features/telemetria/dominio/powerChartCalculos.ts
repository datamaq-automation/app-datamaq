import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import { redondearMaximoLimpio, techoConReferencia } from '@/shared/charts/escalas'
import type { LayoutGrafico } from '@/shared/charts/layout'
import { logDebug } from '@/shared/utils/logger'

export interface OpcionesValorMaximoPotencia {
  lecturasVisibles: LecturaConOrigen[]
  potenciaReferenciaW: number | null
  incluirUmbralesEnEscala: boolean
  umbralPuntaW: number | null
  umbralFueraPuntaW: number | null
  verTotal: boolean
  verFaseR: boolean
  verFaseS: boolean
  verFaseT: boolean
}

export function calcularValorMaximoPotencia(opts: OpcionesValorMaximoPotencia): number {
  const umbralEnEscala = opts.incluirUmbralesEnEscala
    ? Math.max(opts.umbralPuntaW ?? 0, opts.umbralFueraPuntaW ?? 0)
    : 0

  if (opts.potenciaReferenciaW !== null) {
    let max = 0
    for (const l of opts.lecturasVisibles) {
      max = Math.max(max, l.potencia_activa_total_W ?? 0)
      if (opts.verFaseR) max = Math.max(max, l.fase_r.net_active_power_W ?? 0)
      if (opts.verFaseS) max = Math.max(max, l.fase_s.net_active_power_W ?? 0)
      if (opts.verFaseT) max = Math.max(max, l.fase_t.net_active_power_W ?? 0)
    }
    return techoConReferencia(Math.max(max, umbralEnEscala), opts.potenciaReferenciaW, 1000)
  }

  if (opts.lecturasVisibles.length === 0) return 1000
  let max = 0
  for (const l of opts.lecturasVisibles) {
    if (opts.verTotal && l.potencia_activa_total_W) {
      max = Math.max(max, l.potencia_activa_total_W)
    }
    if (opts.verFaseR && l.fase_r.net_active_power_W) {
      max = Math.max(max, l.fase_r.net_active_power_W)
    }
    if (opts.verFaseS && l.fase_s.net_active_power_W) {
      max = Math.max(max, l.fase_s.net_active_power_W)
    }
    if (opts.verFaseT && l.fase_t.net_active_power_W) {
      max = Math.max(max, l.fase_t.net_active_power_W)
    }
    if (!opts.verTotal && !opts.verFaseR && !opts.verFaseS && !opts.verFaseT) {
      if (l.potencia_activa_total_W) max = Math.max(max, l.potencia_activa_total_W)
    }
  }
  return redondearMaximoLimpio(Math.max(max, umbralEnEscala), 1000)
}

export function formatearEjeXPotencia(
  entrada: string | number | undefined,
  tMin: number,
  tMax: number,
  conSegundos: boolean = false,
): string {
  if (entrada === undefined) return ''
  try {
    const d = new Date(entrada)
    if (Number.isNaN(d.getTime())) return ''
    const spanHoras = (tMax - tMin) / 3_600_000

    if (spanHoras > 48) {
      return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
    }
    if (spanHoras > 24) {
      return `${d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })} ${d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })}`
    }
    if (conSegundos) {
      return d.toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
    }
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
  } catch (err) {
    logDebug('telemetria:power_chart:error_formatear_eje_x', {
      error: err instanceof Error ? err.message : String(err),
    })
    return ''
  }
}

export function formatearTooltipFechaPotencia(isoString?: string): string {
  if (!isoString) return ''
  try {
    const d = new Date(isoString)
    if (Number.isNaN(d.getTime())) return ''
    const dia = d.toLocaleDateString('es-AR', { weekday: 'short' })
    const fecha = d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
    const hora = d.toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    return `${dia} ${fecha} ${hora}`
  } catch (err) {
    logDebug('telemetria:power_chart:error_formatear_tooltip', {
      error: err instanceof Error ? err.message : String(err),
    })
    return ''
  }
}

export function calcularMarcasXPotencia(
  lecturasVisibles: LecturaConOrigen[],
  tMin: number,
  tMax: number,
  escalarX: (ts: number) => number,
): Array<{ x: number; etiqueta: string }> {
  const n = lecturasVisibles.length
  if (n === 0) return []
  if (n === 1 || tMax <= tMin) {
    const ts = new Date(lecturasVisibles[0]!.registrado_en).getTime()
    return [
      {
        x: escalarX(ts),
        etiqueta: formatearEjeXPotencia(lecturasVisibles[0]?.registrado_en, tMin, tMax),
      },
    ]
  }

  const cantidadMarcas = 5
  const marcas = []
  const spanMs = tMax - tMin
  const incluirSegundos = spanMs < 5 * 60 * 1000

  for (let i = 0; i < cantidadMarcas; i++) {
    const frac = i / (cantidadMarcas - 1)
    const ts = tMin + frac * spanMs
    marcas.push({
      x: escalarX(ts),
      etiqueta: formatearEjeXPotencia(ts, tMin, tMax, incluirSegundos),
    })
  }
  return marcas
}

export function construirPuntosSeriePotencia(
  lecturas: LecturaConOrigen[],
  extractor: (l: LecturaConOrigen) => number | null,
  escalarX: (ts: number) => number,
  valorMaximo: number,
  layout: LayoutGrafico,
): string {
  return lecturas
    .map((l) => {
      const v = extractor(l) ?? 0
      const x = escalarX(new Date(l.registrado_en).getTime())
      const y = layout.paddingTop + layout.plotHeight - (v / valorMaximo) * layout.plotHeight
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}
