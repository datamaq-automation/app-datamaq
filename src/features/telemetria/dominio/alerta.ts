import type { Alerta, FaseAlerta } from '@/core/types/alerta'
import { AVISO_TABLERO } from '@/features/telemetria/dominio/seguridad'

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

export function obtenerAccionRecomendada(alerta: Alerta): string | null {
  const tipo = alerta.tipo_alerta.toUpperCase()
  if (tipo.includes('COMMUNICATION_LOST')) {
    return `El medidor no se comunica. Fijate si hay luz en el sector y si anda el Wi-Fi de la planta. Si sigue así, avisanos. ${AVISO_TABLERO}`
  }
  if (tipo.includes('LINK_DEGRADED')) {
    return 'La señal Wi-Fi del medidor es débil o inestable. Fijate si anda bien el Wi-Fi de la planta. Si sigue así, avisanos.'
  }
  if (tipo.includes('CRUCE_TI_FASE')) {
    return `La medición de la fase señalada no es coherente y puede no ser confiable. Avisanos y lo revisamos. ${AVISO_TABLERO}`
  }
  if (tipo === 'DESBALANCE_CORRIENTE_CRITICAL') {
    return `Desbalance crítico (>40%): riesgo de disparo o sobrecalentamiento del neutro. Avisanos y lo revisamos. ${AVISO_TABLERO}`
  }
  if (tipo === 'DESBALANCE_CORRIENTE') {
    return `Desbalance moderado (>25%): el consumo está mal repartido entre las fases. Avisanos y lo revisamos. ${AVISO_TABLERO}`
  }
  if (tipo.includes('SECUENCIA_FASES_INVERSA')) {
    return `Secuencia angular inversa (CBA): los motores trifásicos pueden girar al revés. Avisanos y lo revisamos. ${AVISO_TABLERO}`
  }
  if (tipo.includes('SOBRECOMPENSACION_REACTIVA')) {
    return `Banco de capacitores sobredimensionado o con pasos encendidos en vacío. Avisanos y lo revisamos. ${AVISO_TABLERO}`
  }
  return null
}

export function formatearTipoAlerta(tipo: string): string {
  return tipo.replace(/_/g, ' ').toUpperCase()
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
