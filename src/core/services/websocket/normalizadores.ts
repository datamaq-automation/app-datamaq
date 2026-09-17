import type { LecturaInstantanea, MedicionFase } from '@/core/types/telemetria'

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function aNumero(valor: unknown): number | null {
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  if (typeof valor === 'string' && valor.trim() !== '') {
    const n = Number(valor)
    if (Number.isFinite(n)) return n
  }
  return null
}

function obtener(valor: unknown, claves: readonly string[]): unknown {
  if (!esObjeto(valor)) return undefined
  for (const clave of claves) {
    const v = valor[clave]
    if (v !== undefined && v !== null) return v
  }
  return undefined
}

const CLAVES_TENSION = ['voltage_V', 'voltage', 'v', 'V']
const CLAVES_CORRIENTE = ['current_A', 'current', 'i', 'I']
const CLAVES_ACTIVA = ['net_active_power_W', 'active_power', 'p', 'P']
const CLAVES_REACTIVA = ['net_reactive_power_VAR', 'reactive_power', 'q', 'Q']
const CLAVES_APARENTE = ['net_apparent_power_VA', 'apparent_power', 's', 'S']
const CLAVES_FACTOR = ['power_factor', 'pf', 'fp']
const CLAVES_PHI = ['phi_grados', 'phi', 'phase_angle']

function calcularPhiGrados(
  p: number | null,
  q: number | null,
  phiExistente: number | null,
): number | null {
  if (phiExistente !== null && !Number.isNaN(phiExistente)) {
    return phiExistente
  }
  if (p !== null && q !== null && (p !== 0 || q !== 0)) {
    return Math.round(((Math.atan2(q, p) * 180) / Math.PI) * 10) / 10
  }
  return null
}

function normalizarFase(obj: Record<string, unknown>): MedicionFase {
  const p = aNumero(obtener(obj, CLAVES_ACTIVA))
  const q = aNumero(obtener(obj, CLAVES_REACTIVA))
  const phi = aNumero(obtener(obj, CLAVES_PHI))
  return {
    voltage_V: aNumero(obtener(obj, CLAVES_TENSION)),
    current_A: aNumero(obtener(obj, CLAVES_CORRIENTE)),
    net_active_power_W: p,
    net_reactive_power_VAR: q,
    net_apparent_power_VA: aNumero(obtener(obj, CLAVES_APARENTE)),
    power_factor: aNumero(obtener(obj, CLAVES_FACTOR)),
    phi_grados: calcularPhiGrados(p, q, phi),
  }
}

interface Fases {
  faseR: MedicionFase
  faseS: MedicionFase
  faseT: MedicionFase
}

function faseVacia(): MedicionFase {
  return {
    voltage_V: null,
    current_A: null,
    net_active_power_W: null,
    net_reactive_power_VAR: null,
    net_apparent_power_VA: null,
    power_factor: null,
    phi_grados: null,
  }
}

function extraerFases(data: Record<string, unknown>): Fases | null {
  const arreglo = data['f']
  if (Array.isArray(arreglo)) {
    const porNombre: Record<string, Record<string, unknown>> = {}
    for (const item of arreglo) {
      if (!esObjeto(item)) continue
      const nombre = typeof item['n'] === 'string' ? item['n'].trim().toUpperCase() : ''
      if (nombre) porNombre[nombre] = item
    }
    const hayFases = ['R', 'S', 'T', '1', '2', '3'].some((k) => porNombre[k] !== undefined)
    if (hayFases) {
      return {
        faseR: normalizarFase(porNombre['R'] ?? porNombre['1'] ?? {}),
        faseS: normalizarFase(porNombre['S'] ?? porNombre['2'] ?? {}),
        faseT: normalizarFase(porNombre['T'] ?? porNombre['3'] ?? {}),
      }
    }
  }
  const r = obtener(data, ['phase_r', 'fase_r', 'phase_1'])
  const s = obtener(data, ['phase_s', 'fase_s', 'phase_2'])
  const t = obtener(data, ['phase_t', 'fase_t', 'phase_3'])
  if (esObjeto(r) || esObjeto(s) || esObjeto(t)) {
    return {
      faseR: esObjeto(r) ? normalizarFase(r) : faseVacia(),
      faseS: esObjeto(s) ? normalizarFase(s) : faseVacia(),
      faseT: esObjeto(t) ? normalizarFase(t) : faseVacia(),
    }
  }
  // Formato raíz monofásico compacto: `{ n: 'R', v, i, p, q }` (sin arreglo `f`).
  const nombre = typeof data['n'] === 'string' ? data['n'].trim().toUpperCase() : ''
  if (nombre === 'R' || nombre === '1') {
    return { faseR: normalizarFase(data), faseS: faseVacia(), faseT: faseVacia() }
  }
  if (nombre === 'S' || nombre === '2') {
    return { faseR: faseVacia(), faseS: normalizarFase(data), faseT: faseVacia() }
  }
  if (nombre === 'T' || nombre === '3') {
    return { faseR: faseVacia(), faseS: faseVacia(), faseT: normalizarFase(data) }
  }
  return null
}

function sumarFases(...valores: Array<number | null>): number | null {
  const presentes = valores.filter((v): v is number => v !== null)
  if (presentes.length === 0) return null
  return presentes.reduce((acc, v) => acc + v, 0)
}

/**
 * Vía de fallback para backends anteriores u otros productores crudos que no emiten el
 * `LecturaInstantaneaDTO` normalizado. Usada por `parsearMensajeInst` cuando el parseo directo
 * contra el schema falla.
 */
export function normalizarLecturaInstantanea(
  data: Record<string, unknown>,
  deviceId: string,
  registradoEn: string,
): LecturaInstantanea | null {
  if (!esObjeto(data)) return null
  const fases = extraerFases(data)
  if (!fases) return null

  const total = esObjeto(data['total']) ? data['total'] : esObjeto(data['tot']) ? data['tot'] : data

  let pTot = aNumero(obtener(total, ['net_active_power_W', 'p_tot', 'total_active_power']))
  let qTot = aNumero(obtener(total, ['net_reactive_power_VAR', 'q_tot', 'total_reactive_power']))
  let sTot = aNumero(obtener(total, ['net_apparent_power_VA', 's_tot', 'total_apparent_power']))
  let fpTot = aNumero(obtener(total, ['power_factor', 'fp_tot', 'pf_tot', 'total_power_factor']))

  if (pTot === null) {
    pTot = sumarFases(
      fases.faseR.net_active_power_W,
      fases.faseS.net_active_power_W,
      fases.faseT.net_active_power_W,
    )
  }
  if (qTot === null) {
    qTot = sumarFases(
      fases.faseR.net_reactive_power_VAR,
      fases.faseS.net_reactive_power_VAR,
      fases.faseT.net_reactive_power_VAR,
    )
  }
  if (sTot === null) {
    sTot = sumarFases(
      fases.faseR.net_apparent_power_VA,
      fases.faseS.net_apparent_power_VA,
      fases.faseT.net_apparent_power_VA,
    )
  }
  if (fpTot === null && pTot !== null && sTot !== null && sTot > 0) {
    fpTot = pTot / sTot
  }

  const phiTot = aNumero(obtener(total, ['phi_total_grados', 'phi_tot', 'total_phase_angle']))
  const iNeutro = aNumero(
    obtener(data, ['corriente_neutro_estimada_A', 'i_n', 'in_est', 'neutral_current_A']),
  )
  const desbalanceV = aNumero(
    obtener(data, ['desbalance_tension_porcentaje', 'desbalance_vur', 'vur']),
  )

  return {
    id: null,
    dispositivo_id: deviceId,
    registrado_en: registradoEn,
    fase_r: fases.faseR,
    fase_s: fases.faseS,
    fase_t: fases.faseT,
    potencia_activa_total_W: pTot,
    potencia_reactiva_total_VAR: qTot,
    potencia_aparente_total_VA: sTot,
    factor_potencia_total: fpTot,
    phi_total_grados: calcularPhiGrados(pTot, qTot, phiTot),
    desbalance_tension_porcentaje: desbalanceV,
    corriente_neutro_estimada_A: iNeutro,
  }
}
