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

const partesEnPlanta = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function descomponer(fecha: Date): Record<string, string> {
  return Object.fromEntries(partesEnPlanta.formatToParts(fecha).map((p) => [p.type, p.value]))
}

/**
 * Momento de una alarma en hora argentina: «14:25» si es de hoy, «14/12 14:25» si no, y con el año
 * si es de otro. Una alarma puede seguir abierta semanas: con la hora sola parecería de hoy.
 */
export function formatearMomentoAlerta(iso: string, ahora: Date = new Date()): string {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  const f = descomponer(fecha)
  const hoy = descomponer(ahora)
  const hora = `${f.hour}:${f.minute}`
  if (f.year !== hoy.year) return `${f.day}/${f.month}/${f.year} ${hora}`
  if (f.month !== hoy.month || f.day !== hoy.day) return `${f.day}/${f.month} ${hora}`
  return hora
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
