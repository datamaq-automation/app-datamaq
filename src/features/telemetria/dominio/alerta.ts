import type { Alerta, FaseAlerta } from '@/core/types/alerta'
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

export function obtenerAccionRecomendada(alerta: Alerta): string | null {
  const tipo = alerta.tipo_alerta.toUpperCase()
  if (tipo.includes('COMMUNICATION_LOST')) {
    return 'Corte de comunicación: Verificar suministro eléctrico y enlace Wi-Fi local del medidor.'
  }
  if (tipo.includes('LINK_DEGRADED')) {
    return 'Degradación de enlace: Verificar intensidad de señal RSSI y estabilidad del AP Wi-Fi en planta.'
  }
  if (tipo.includes('CRUCE_TI_FASE')) {
    return 'Verificar orientación física del sensor TI en la fase señalada.'
  }
  if (tipo === 'DESBALANCE_CORRIENTE_CRITICAL') {
    return 'Desbalance crítico (>40%): riesgo de disparo o sobrecalentamiento del neutro.'
  }
  if (tipo === 'DESBALANCE_CORRIENTE') {
    return 'Desbalance moderado (>25%): revisar distribución de cargas entre fases.'
  }
  if (tipo.includes('SECUENCIA_FASES_INVERSA')) {
    return 'Secuencia angular inversa (CBA): advertencia de riesgo de rotación inversa en motores trifásicos.'
  }
  if (tipo.includes('SOBRECOMPENSACION_REACTIVA')) {
    return 'Banco de capacitores sobredimensionado o con pasos encendidos en vacío.'
  }
  return null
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
