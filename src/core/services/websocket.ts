import { LecturaInstantaneaSchema } from '@/core/schemas/telemetria'
import { MensajeWSSchema } from '@/core/schemas/websocket'
import type { MensajeWS } from '@/core/types/websocket'
import type { AcumuladoEnergia, LecturaInstantanea, MedicionFase } from '@/core/types/telemetria'
import {
  RECONNECT_BASE_MS,
  RECONNECT_MAX_MS,
  WS_CLOSE_TOKEN_INVALIDO,
  WS_URL,
} from '@/shared/config/constants'
import { logDebug, logError, logInfo, logWarn } from '@/shared/utils/logger'

export function resolverUrlWebSocket(url: string = WS_URL): string {
  if (url.startsWith('ws://') || url.startsWith('wss://')) {
    return url
  }
  if (typeof window !== 'undefined' && window.location) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const path = url.startsWith('/') ? url : `/${url}`
    return `${proto}//${host}${path}`
  }
  return url
}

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

function normalizarFase(obj: Record<string, unknown>): MedicionFase {
  return {
    voltage_V: aNumero(obtener(obj, CLAVES_TENSION)),
    current_A: aNumero(obtener(obj, CLAVES_CORRIENTE)),
    net_active_power_W: aNumero(obtener(obj, CLAVES_ACTIVA)),
    net_reactive_power_VAR: aNumero(obtener(obj, CLAVES_REACTIVA)),
    net_apparent_power_VA: aNumero(obtener(obj, CLAVES_APARENTE)),
    power_factor: aNumero(obtener(obj, CLAVES_FACTOR)),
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
    desbalance_tension_porcentaje: desbalanceV,
    corriente_neutro_estimada_A: iNeutro,
  }
}

export type ResultadoParseoInst = { ok: true; lectura: LecturaInstantanea } | { ok: false }

/**
 * Parsea el payload del subtópico `inst` del WebSocket.
 *
 * Vía primaria: el backend emite el `LecturaInstantaneaDTO` normalizado (mismo contrato que
 * REST), por lo que se valida directo con `LecturaInstantaneaSchema` — fuente de verdad única.
 * Vía de fallback: para backends anteriores u otros productores crudos, delega en
 * `normalizarLecturaInstantanea` (arreglo `f` o raíz `root-n`).
 */
export function parsearMensajeInst(
  data: Record<string, unknown>,
  deviceIdDelTopic: string | null,
  receivedAt: string,
): ResultadoParseoInst {
  try {
    const dataNormalizada =
      !data['dispositivo_id'] && deviceIdDelTopic
        ? { ...data, dispositivo_id: deviceIdDelTopic }
        : data

    const directo = LecturaInstantaneaSchema.safeParse(dataNormalizada)
    if (directo.success) {
      logDebug('ws:parseo_inst_directo_ok', {
        dispositivo_id: directo.data.dispositivo_id,
        potencia_W: directo.data.potencia_activa_total_W,
      })
      return { ok: true, lectura: directo.data }
    }

    logDebug('ws:parseo_inst_directo_fallo', {
      issues: directo.error.issues,
      dataKeys: Object.keys(data),
    })

    if (deviceIdDelTopic === null) {
      logWarn('ws:parseo_inst_sin_device_id_topic', { dataKeys: Object.keys(data) })
      return { ok: false }
    }

    const legacy = normalizarLecturaInstantanea(data, deviceIdDelTopic, receivedAt)
    if (legacy) {
      logInfo('ws:parseo_inst_legacy_ok', {
        dispositivo_id: legacy.dispositivo_id,
        potencia_W: legacy.potencia_activa_total_W,
      })
      return { ok: true, lectura: legacy }
    }

    logWarn('ws:parseo_inst_fallo_total', {
      deviceIdFallback: deviceIdDelTopic,
      dataKeys: Object.keys(data),
    })
    return { ok: false }
  } catch (err) {
    logError('ws:parseo_inst_excepcion', { error: err, deviceIdFallback: deviceIdDelTopic })
    return { ok: false }
  }
}

export function normalizarAcumuladoEnergia(
  data: Record<string, unknown>,
  deviceId: string,
  registradoEn: string,
): AcumuladoEnergia | null {
  if (!esObjeto(data)) return null
  const total = esObjeto(data['total']) ? data['total'] : data

  const eActImp = aNumero(
    obtener(total, ['imported_active_energy_KWH', 'ae_imp', 'ae_imported', 'm_ae_imp']),
  )
  const eActExp = aNumero(
    obtener(total, ['exported_active_energy_KWH', 'ae_exp', 'ae_exported', 'm_ae_exp']),
  )
  const eReactImp = aNumero(
    obtener(total, ['imported_reactive_energy_KVARH', 're_imp', 're_imported', 'm_re_imp']),
  )
  const eReactExp = aNumero(
    obtener(total, ['exported_reactive_energy_KVARH', 're_exp', 're_exported', 'm_re_exp']),
  )
  let eAct = aNumero(obtener(total, ['net_active_energy_KWH', 'ae_net', 'ae_tot']))
  let eReact = aNumero(obtener(total, ['net_reactive_energy_KVARH', 're_net', 're_tot']))

  if (eAct === null && eActImp !== null) {
    eAct = eActExp !== null ? eActImp - eActExp : eActImp
  }
  if (eReact === null && eReactImp !== null) {
    eReact = eReactExp !== null ? eReactImp - eReactExp : eReactImp
  }

  const sinDatos =
    eAct === null &&
    eReact === null &&
    eActImp === null &&
    eActExp === null &&
    eReactImp === null &&
    eReactExp === null
  if (sinDatos) return null

  return {
    id: null,
    dispositivo_id: deviceId,
    registrado_en: registradoEn,
    net_active_energy_kwh: eAct,
    net_reactive_energy_kvarh: eReact,
    imported_active_energy_kwh: eActImp,
    exported_active_energy_kwh: eActExp,
    imported_reactive_energy_kvarh: eReactImp,
    exported_reactive_energy_kvarh: eReactExp,
  }
}

const SUBTOPICOS_CONOCIDOS = ['inst', 'alertas', 'acc', 'energyio', 'status', 'event']

/** Extrae el device_id (MAC o UUID) de un topic MQTT `.../.../{mac}/{subtopico}` o `devices/{id}/inst`. */
export function extraerDeviceIdDeTopic(topic: string): string | null {
  if (!topic || typeof topic !== 'string') return null
  const partes = topic.split('/').filter(Boolean)
  if (partes.length < 2) return null
  const ultimo = partes[partes.length - 1]?.toLowerCase()
  if (ultimo && SUBTOPICOS_CONOCIDOS.includes(ultimo) && partes.length >= 2) {
    return partes[partes.length - 2] ?? null
  }
  return partes.length >= 3 ? (partes[2] ?? null) : null
}

/** Extrae el subtópico MQTT (`inst`, `acc`, `energyio`, `status`, `event`). */
export function extraerSubtopico(topic: string): string | null {
  if (!topic || typeof topic !== 'string') return null
  const partes = topic.split('/').filter(Boolean)
  const ultimo = partes[partes.length - 1]?.toLowerCase()
  if (ultimo && SUBTOPICOS_CONOCIDOS.includes(ultimo)) {
    return ultimo
  }
  return partes.length >= 4 ? (partes[3] ?? null) : null
}

export type EscuchadorMensaje = (mensaje: MensajeWS) => void
export type EscuchadorEstado = (estado: import('@/core/types/websocket').EstadoConexion) => void

export class WebSocketClient {
  private socket: WebSocket | null = null
  private reintentos = 0
  private cerradoManualmente = false
  private temporizadorReconexion: ReturnType<typeof setTimeout> | null = null
  private readonly url: string
  private escuchadorMensaje: EscuchadorMensaje | null = null
  private escuchadorEstado: EscuchadorEstado | null = null

  constructor(url: string = WS_URL) {
    this.url = resolverUrlWebSocket(url)
  }

  conectar(onMensaje: EscuchadorMensaje, onEstado?: EscuchadorEstado): void {
    this.escuchadorMensaje = onMensaje
    this.escuchadorEstado = onEstado ?? null
    this.cerradoManualmente = false
    this.abrir()
  }

  private abrir(): void {
    this.escuchadorEstado?.('conectando')
    logInfo('ws:conectando', { url: this.url })
    try {
      this.socket = new WebSocket(this.url)
    } catch (err) {
      logError('ws:error_abrir_socket', { error: err, url: this.url })
      this.escuchadorEstado?.('desconectado')
      this.programarReconexion()
      return
    }
    this.socket.onopen = () => {
      this.reintentos = 0
      logInfo('ws:conectado', { url: this.url })
      this.escuchadorEstado?.('conectado')
    }
    this.socket.onerror = (evento: Event) => {
      logError('ws:error', { url: this.url, error: evento })
    }
    this.socket.onmessage = (evento: MessageEvent) => {
      this.procesar(evento.data)
    }
    this.socket.onclose = (evento: CloseEvent) => {
      logWarn('ws:desconectado', {
        url: this.url,
        code: evento.code,
        reason: evento.reason,
        wasClean: evento.wasClean,
      })
      this.escuchadorEstado?.('desconectado')
      this.socket = null
      if (evento.code === WS_CLOSE_TOKEN_INVALIDO) {
        window.dispatchEvent(new CustomEvent('auth:unauthorized'))
        return
      }
      if (!this.cerradoManualmente) this.programarReconexion()
    }
  }

  private procesar(datos: unknown): void {
    try {
      let crudo: unknown = datos
      if (typeof datos === 'string') {
        try {
          crudo = JSON.parse(datos)
        } catch (err) {
          logError('ws:json_invalido', { error: err, datos })
          return
        }
      }
      logDebug('ws:mensaje_crudo_recibido', { crudo })
      const resultado = MensajeWSSchema.safeParse(crudo)
      if (resultado.success) {
        this.escuchadorMensaje?.(resultado.data)
      } else {
        logWarn('ws:mensaje_schema_invalido', {
          issues: resultado.error.issues,
          crudo,
        })
      }
    } catch (err) {
      logError('ws:procesar_excepcion', { error: err })
    }
  }

  private programarReconexion(): void {
    if (this.temporizadorReconexion !== null) return
    const demora = Math.min(RECONNECT_BASE_MS * 2 ** this.reintentos, RECONNECT_MAX_MS)
    this.reintentos += 1
    logInfo('ws:programando_reconexion', { intento: this.reintentos, demoraMs: demora })
    this.temporizadorReconexion = setTimeout(() => {
      this.temporizadorReconexion = null
      if (!this.cerradoManualmente) this.abrir()
    }, demora)
  }

  reconectar(): void {
    if (this.temporizadorReconexion !== null) {
      clearTimeout(this.temporizadorReconexion)
      this.temporizadorReconexion = null
    }
    if (this.socket) {
      this.socket.onclose = null
      this.socket.close()
      this.socket = null
    }
    this.cerradoManualmente = false
    this.reintentos = 0
    this.abrir()
  }

  desconectar(): void {
    this.cerradoManualmente = true
    if (this.temporizadorReconexion !== null) {
      clearTimeout(this.temporizadorReconexion)
      this.temporizadorReconexion = null
    }
    if (this.socket) {
      this.socket.onclose = null
      this.socket.close()
      this.socket = null
    }
    this.escuchadorEstado?.('desconectado')
  }
}
