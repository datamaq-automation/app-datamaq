import type { Alerta, FaseAlerta } from '@/core/types/alerta'
import { AVISAR_SI_SE_REPITE, AVISO_TABLERO } from '@/features/telemetria/dominio/seguridad'
import { logWarn } from '@/shared/utils/logger'

export function esCritica(severidad: string): boolean {
  const s = severidad.toLowerCase()
  return s === 'critical' || s === 'critica' || s === 'alta'
}

export function esAdvertencia(severidad: string): boolean {
  const s = severidad.toLowerCase()
  return s === 'warning' || s === 'advertencia' || s === 'media'
}

export function obtenerFase(alerta: Alerta): FaseAlerta | null {
  if (alerta.fase) {
    const f = alerta.fase.toUpperCase()
    if (f === 'L1') return 'R'
    if (f === 'L2') return 'S'
    if (f === 'L3') return 'T'
    if (f === 'R' || f === 'S' || f === 'T' || f === 'N' || f === '3F' || f === 'TOTAL') {
      return f as FaseAlerta
    }
  }
  const tipo = alerta.tipo_alerta.toLowerCase()
  const msg = alerta.mensaje.toLowerCase()

  if (/(?:^|[_ ])(r|l1)(?:[_ ]|$)/.test(tipo) || msg.includes('fase r') || msg.includes('fase l1'))
    return 'R'
  if (/(?:^|[_ ])(s|l2)(?:[_ ]|$)/.test(tipo) || msg.includes('fase s') || msg.includes('fase l2'))
    return 'S'
  if (/(?:^|[_ ])(t|l3)(?:[_ ]|$)/.test(tipo) || msg.includes('fase t') || msg.includes('fase l3'))
    return 'T'
  if (/(?:^|[_ ])n(?:[_ ]|$)/.test(tipo) || msg.includes('neutro')) return 'N'

  if (
    tipo.includes('desbalance') ||
    tipo.includes('factor_potencia') ||
    tipo.includes('trifas') ||
    tipo.includes('total') ||
    tipo.includes('secuencia_fases') ||
    tipo.includes('sobrecompensacion')
  ) {
    return '3F'
  }

  return null
}

/** Problemas en la instalación del medidor: la solución está adentro del tablero. */
export function esDeInstalacion(alerta: Alerta): boolean {
  const tipo = alerta.tipo_alerta.toUpperCase()
  return (
    /(^|_)TIS?(_|$)/.test(tipo) ||
    tipo.includes('POTENCIA_NEGATIVA') ||
    tipo.includes('SECUENCIA_FASES_INVERSA')
  )
}

function frasesRecomendadas(alerta: Alerta): string[] {
  const tipo = alerta.tipo_alerta.toUpperCase()
  if (tipo.includes('COMMUNICATION_LOST')) {
    return [
      'El medidor no se comunica. Fijate si hay luz en el sector y si anda el Wi-Fi de la planta.',
      AVISAR_SI_SE_REPITE,
      AVISO_TABLERO,
    ]
  }
  if (tipo.includes('LINK_DEGRADED')) {
    return [
      'La señal Wi-Fi del medidor es débil o inestable. Fijate si anda bien el Wi-Fi de la planta.',
      AVISAR_SI_SE_REPITE,
    ]
  }
  if (tipo === 'DESBALANCE_CORRIENTE_CRITICAL') {
    return [
      'Desbalance crítico (>40%): riesgo de disparo o sobrecalentamiento del neutro.',
      AVISAR_SI_SE_REPITE,
    ]
  }
  if (tipo === 'DESBALANCE_CORRIENTE') {
    return [
      'Desbalance moderado (>25%): el consumo está mal repartido entre las fases.',
      AVISAR_SI_SE_REPITE,
    ]
  }
  if (tipo.includes('SECUENCIA_FASES_INVERSA')) {
    return [
      'Secuencia angular inversa (CBA): los motores trifásicos pueden girar al revés.',
      AVISAR_SI_SE_REPITE,
      AVISO_TABLERO,
    ]
  }
  if (tipo.includes('SOBRECOMPENSACION_REACTIVA')) {
    return [
      'Banco de capacitores sobredimensionado o con pasos encendidos en vacío.',
      AVISAR_SI_SE_REPITE,
    ]
  }
  // El mensaje ya dice qué se detectó.
  if (esDeInstalacion(alerta)) return [AVISAR_SI_SE_REPITE, AVISO_TABLERO]
  return []
}

/** Sin las frases que el mensaje del backend ya dice: van juntas. */
function sinRepetir(alerta: Alerta, frases: string[]): string | null {
  return frases.filter((frase) => !alerta.mensaje.includes(frase)).join(' ') || null
}

export function obtenerAccionRecomendada(alerta: Alerta): string | null {
  return sinRepetir(alerta, frasesRecomendadas(alerta))
}

/** Acompaña al mensaje donde la alarma se lista sin acción recomendada. */
export function avisoDeInstalacion(alerta: Alerta): string | null {
  return esDeInstalacion(alerta) ? sinRepetir(alerta, [AVISAR_SI_SE_REPITE, AVISO_TABLERO]) : null
}

export function formatearTipoAlerta(tipo: string): string {
  return tipo.replace(/_/g, ' ').toUpperCase()
}

export function formatearHoraAlerta(iso: string): string {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
  } catch (err) {
    logWarn('telemetria:alerta:error_formatear_hora', {
      error: err instanceof Error ? err.message : String(err),
    })
    return iso
  }
}

export function formatearDuracion(segundos: number | null | undefined): string | null {
  if (segundos === null || segundos === undefined || segundos <= 0) return null
  const s = Math.round(segundos)
  if (s < 60) return `${s}s`
  const min = Math.floor(s / 60)
  const segRestantes = s % 60
  if (min < 60) {
    return segRestantes > 0 ? `${min}m ${segRestantes}s` : `${min}m`
  }
  const horas = Math.floor(min / 60)
  const minRestantes = min % 60
  return minRestantes > 0 ? `${horas}h ${minRestantes}m` : `${horas}h`
}
