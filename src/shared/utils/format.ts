/** Formateo de magnitudes físicas para presentación. */

const GUION = '—'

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

/**
 * Calcula la potencia reactiva necesaria (en VAR) para elevar el factor de potencia actual al objetivo normativo (por defecto 0.95).
 * Fórmula: Qc = P * (tan(acos(fp_actual)) - tan(acos(fp_objetivo)))
 */
export function calcularCompensacionReactiva(
  potenciaActivaW: number | null,
  factorPotenciaActual: number | null,
  factorPotenciaObjetivo = 0.95,
): number {
  if (
    potenciaActivaW === null ||
    factorPotenciaActual === null ||
    potenciaActivaW <= 0 ||
    factorPotenciaActual <= 0 ||
    factorPotenciaActual >= factorPotenciaObjetivo ||
    factorPotenciaActual > 1
  ) {
    return 0
  }
  const phiActual = Math.acos(factorPotenciaActual)
  const phiObjetivo = Math.acos(factorPotenciaObjetivo)
  const tanPhiActual = Math.tan(phiActual)
  const tanPhiObjetivo = Math.tan(phiObjetivo)
  const deltaTan = tanPhiActual - tanPhiObjetivo
  return deltaTan > 0 ? Math.round(potenciaActivaW * deltaTan) : 0
}

export function formatearEnergia(kwh: number | null): string {
  if (kwh === null) return GUION
  if (kwh >= 1_000) return `${(kwh / 1_000).toFixed(2)} MWh`
  return `${kwh.toFixed(2)} kWh`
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
  return fecha.toLocaleString('es-AR')
}

export function formatearMonedaARS(monto: number | null): string {
  if (monto === null) return GUION
  return `$ ${monto.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
