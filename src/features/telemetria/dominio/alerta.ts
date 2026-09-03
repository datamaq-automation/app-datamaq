import type { Alerta, FaseAlerta } from '@/core/types/alerta'

export function esCritica(severidad: string): boolean {
  const s = severidad.toLowerCase()
  return s === 'critical' || s === 'critica' || s === 'alta'
}

export function esAdvertencia(severidad: string): boolean {
  const s = severidad.toLowerCase()
  return s === 'warning' || s === 'advertencia' || s === 'media'
}

export function obtenerFase(alerta: Alerta): FaseAlerta | null {
  if (alerta.fase) return alerta.fase
  const tipo = alerta.tipo_alerta.toLowerCase()
  const msg = alerta.mensaje.toLowerCase()
  if (tipo.includes('_r') || msg.includes('fase r')) return 'R'
  if (tipo.includes('_s') || msg.includes('fase s')) return 'S'
  if (tipo.includes('_t') || msg.includes('fase t')) return 'T'
  if (tipo.includes('_n') || msg.includes('neutro')) return 'N'
  if (
    tipo.includes('desbalance') ||
    tipo.includes('factor_potencia') ||
    tipo.includes('trifas') ||
    tipo.includes('total')
  )
    return '3F'
  return null
}

export function formatearTipoAlerta(tipo: string): string {
  return tipo.replace(/_/g, ' ').toUpperCase()
}

export function formatearHoraAlerta(iso: string): string {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  } catch {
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
