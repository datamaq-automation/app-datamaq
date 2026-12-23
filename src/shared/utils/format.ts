/** Formateo de magnitudes físicas para presentación. */

export const GUION = '—'

export function formatearPotencia(vatios: number | null): string {
  if (vatios === null) return GUION
  if (vatios >= 1_000_000) return `${(vatios / 1_000_000).toFixed(2)} MW`
  if (vatios >= 1_000) return `${(vatios / 1_000).toFixed(2)} kW`
  return `${vatios.toFixed(1)} W`
}

export function formatearPotenciaReactiva(varVal: number | null): string {
  if (varVal === null) return GUION
  const abs = Math.abs(varVal)
  if (abs >= 1_000_000) return `${(varVal / 1_000_000).toFixed(2)} MVAR`
  if (abs >= 1_000) return `${(varVal / 1_000).toFixed(2)} kVAR`
  return `${varVal.toFixed(1)} VAR`
}

export function formatearPotenciaAparente(va: number | null): string {
  if (va === null) return GUION
  if (va >= 1_000_000) return `${(va / 1_000_000).toFixed(2)} MVA`
  if (va >= 1_000) return `${(va / 1_000).toFixed(2)} kVA`
  return `${va.toFixed(1)} VA`
}

export function formatearEnergia(kwh: number | null): string {
  if (kwh === null) return GUION
  if (kwh >= 1_000)
    return `${(kwh / 1_000).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MWh`
  return `${kwh.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kWh`
}

export function formatearFactorPotencia(valor: number | null): string {
  if (valor === null) return GUION
  return valor.toFixed(2)
}

export function formatearTension(voltios: number | null): string {
  if (voltios === null) return GUION
  return `${voltios.toFixed(1)} V`
}

export function formatearAmperaje(amperios: number | null): string {
  if (amperios === null) return GUION
  return `${amperios.toFixed(2)} A`
}

export function formatearTensionNeutro(voltios: number | null): string {
  if (voltios === null) return GUION
  return `${voltios.toFixed(2)} V`
}

export function formatearFecha(iso: string | null): string {
  if (iso === null) return GUION
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return GUION
  // `es-AR` usa 12 h sin a. m./p. m.: sin `h23`, las 22:34 se muestran como 10:34.
  return fecha.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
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
 * Momento en hora argentina: «14:25» si es de hoy, «14/12 14:25» si no, y con el año
 * si es de otro. Una alarma o un caso puede seguir abierta semanas: con la hora sola parecería de hoy.
 */
export function formatearMomento(iso: string, ahora: Date = new Date()): string {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  const f = descomponer(fecha)
  const hoy = descomponer(ahora)
  const hora = `${f.hour}:${f.minute}`
  if (f.year !== hoy.year) return `${f.day}/${f.month}/${f.year} ${hora}`
  if (f.month !== hoy.month || f.day !== hoy.day) return `${f.day}/${f.month} ${hora}`
  return hora
}

export function formatearMonedaARS(monto: number | null): string {
  if (monto === null) return GUION
  return `$ ${monto.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/**
 * Antigüedad relativa de una lectura, en escalas legibles (`hace Xs/Xm/Xh/Xd`).
 * `iso` nulo o inválido devuelve `"—"`; diferencias negativas se claman a cero.
 */
export function formatearEdadRelativa(iso: string | null, ahora: Date): string {
  const fecha = iso === null ? null : new Date(iso)
  if (fecha === null || Number.isNaN(fecha.getTime())) return GUION
  const diffMs = Math.max(0, ahora.getTime() - fecha.getTime())
  const segundos = Math.floor(diffMs / 1_000)
  if (segundos < 60) return `hace ${segundos}s`
  const minutos = Math.floor(segundos / 60)
  if (minutos < 60) return `hace ${minutos}m`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `hace ${horas}h`
  return `hace ${Math.floor(horas / 24)}d`
}

/**
 * Verdadero estricto cuando la lectura supera `umbralMs` de antigüedad.
 * `iso` nulo/inválido o diferencia negativa (reloj adelantado) → `false`.
 */
export function esObsoleto(iso: string | null, ahora: Date, umbralMs: number): boolean {
  const fecha = iso === null ? null : new Date(iso)
  if (fecha === null || Number.isNaN(fecha.getTime())) return false
  const diffMs = ahora.getTime() - fecha.getTime()
  if (diffMs < 0) return false
  return diffMs > umbralMs
}
