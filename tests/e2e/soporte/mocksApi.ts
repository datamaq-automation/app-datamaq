import type { Page, Route } from '@playwright/test'

/** Estados de pantalla que cubre la auditoría de UI/UX. */
export type Escenario = 'normal' | 'vacio' | 'error' | 'obsoleto' | 'carga'

export const PLANTA_ID = '550e8400-e29b-41d4-a716-446655440000'
export const DISPOSITIVO_ID = '660e8400-e29b-41d4-a716-446655440001'
const NODO_RAIZ = 'nodo-acometida'
const BASE = `/plantas/planta-alfa`
const MINUTO = 60_000

export const PANTALLAS: { nombre: string; ruta: string; publica?: boolean }[] = [
  { nombre: 'login', ruta: '/login', publica: true },
  { nombre: 'dashboard-planta', ruta: BASE },
  { nombre: 'dashboard-nodo', ruta: `${BASE}/nodos/${NODO_RAIZ}` },
  { nombre: 'dashboard-dispositivo', ruta: `${BASE}/dispositivos/${DISPOSITIVO_ID}` },
  { nombre: 'unifilar', ruta: `${BASE}/unifilar` },
  { nombre: 'analisis-cargas', ruta: `${BASE}/analisis-cargas` },
  { nombre: 'maquinas', ruta: `${BASE}/maquinas` },
  { nombre: 'facturas', ruta: `${BASE}/facturas` },
  { nombre: 'dispositivos', ruta: '/dispositivos' },
  { nombre: 'perfil', ruta: '/perfil' },
  { nombre: 'asistencia', ruta: '/asistencia' },
  { nombre: 'asistencia-caso', ruta: '/asistencia/casos/caso-1' },
]

const creado = { creado_en: '2026-08-17T12:00:00Z', actualizado_en: '2026-08-17T12:00:00Z' }

const planta = {
  id: PLANTA_ID,
  organizacion_id: 'org-1',
  nombre: 'Planta Alfa',
  slug: 'planta-alfa',
  direccion: null,
  latitud: null,
  longitud: null,
  ...creado,
}

const dispositivo = {
  id: DISPOSITIVO_ID,
  device_uid: 'aa:bb:cc:dd:ee:ff',
  nombre: 'Medidor Tablero General',
  modelo: 'SmartPlus',
  tipo_instalacion: 'CONSUMO',
  fases_con_ti: 'R,S,T',
  planta_id: PLANTA_ID,
  nodo_unifilar_id: 'nodo-tgbt',
  numero_serie: 'SN-001',
  version_hw: null,
  version_fw: null,
  ubicacion_tag: 'TGBT Trafo 1',
  esta_activo: true,
  estado: 'online',
  visto_por_ultima_vez: '2026-08-17T22:15:00-03:00',
  ...creado,
}

function nodo(id: string, parentId: string | null, nombre: string, tipo: string, orden: number) {
  const mt = tipo === 'acometida'
  return {
    id,
    parent_id: parentId,
    nombre,
    tipo,
    nivel_tension: mt ? 'MT' : 'BT',
    device_id: id === 'nodo-tgbt' ? DISPOSITIVO_ID : null,
    es_virtual: mt,
    orden,
    tension_nominal_V: mt ? 13200 : 380,
  }
}

const nodos = [
  nodo(NODO_RAIZ, null, 'Acometida EDELAP', 'acometida', 0),
  nodo('nodo-trafo', NODO_RAIZ, 'Transformador 1', 'transformador', 1),
  nodo('nodo-tgbt', 'nodo-trafo', 'TGBT Trafo 1', 'tgbt', 2),
  nodo('nodo-ccm', 'nodo-tgbt', 'CCM Extrusión', 'seccional', 3),
]

function fase(v: number, i: number, p: number, q: number) {
  const s = Math.hypot(p, q)
  return {
    voltage_V: v,
    current_A: i,
    net_active_power_W: p,
    net_reactive_power_VAR: q,
    net_apparent_power_VA: s,
    power_factor: p / s,
    thd_v_pct: 2.1,
    thd_i_pct: 8.4,
  }
}

export function lectura(momento: number, factor = 1) {
  const r = fase(223.4, 61.2 * factor, 12_800 * factor, 4_900 * factor)
  const s = fase(222.1, 58.7 * factor, 12_100 * factor, 4_700 * factor)
  const t = fase(223.9, 63.0 * factor, 13_200 * factor, 5_000 * factor)
  const p = r.net_active_power_W + s.net_active_power_W + t.net_active_power_W
  const q = r.net_reactive_power_VAR + s.net_reactive_power_VAR + t.net_reactive_power_VAR
  return {
    id: momento,
    dispositivo_id: DISPOSITIVO_ID,
    registrado_en: new Date(momento).toISOString(),
    fase_r: r,
    fase_s: s,
    fase_t: t,
    potencia_activa_total_W: p,
    potencia_reactiva_total_VAR: q,
    potencia_aparente_total_VA: Math.hypot(p, q),
    factor_potencia_total: p / Math.hypot(p, q),
  }
}

function serie(fin: number) {
  return Array.from({ length: 96 }, (_, i) =>
    lectura(fin - (95 - i) * 15 * MINUTO, 0.7 + 0.3 * Math.sin(i / 9)),
  )
}

function energias(fin: number) {
  return Array.from({ length: 14 }, (_, i) => ({
    periodo: new Date(fin - (13 - i) * 24 * 60 * MINUTO).toISOString().slice(0, 10),
    energia_activa_neta_kwh: 610 + 40 * Math.sin(i),
    periodos_sin_datos_previos: 0,
  }))
}

function resumenNodo(fin: number) {
  const l = lectura(fin)
  const conDesbalance = (f: ReturnType<typeof fase>) => ({ ...f, desbalance_tension_pct: 0.4 })
  return {
    planta_id: PLANTA_ID,
    nodo_id: NODO_RAIZ,
    es_virtual: true,
    dispositivos_ids: [DISPOSITIVO_ID],
    potencia_activa_total_w: l.potencia_activa_total_W,
    potencia_reactiva_total_var: l.potencia_reactiva_total_VAR,
    potencia_aparente_total_va: l.potencia_aparente_total_VA,
    factor_desplazamiento_total: l.factor_potencia_total,
    dispositivos_sin_dato: [],
    energia_agregada: energias(fin),
    registrado_en: l.registrado_en,
    agregado_por_fase: {
      fase_r: conDesbalance(l.fase_r),
      fase_s: conDesbalance(l.fase_s),
      fase_t: conDesbalance(l.fase_t),
    },
    nivel_tension: 'BT',
    magnitud_tension_canonica: 'FASE',
    potencia_contratada_punta_kw: 60,
    potencia_contratada_fuera_punta_kw: 60,
    potencia_adquirida_punta_en_curso_kw: 41,
    potencia_adquirida_fuera_punta_en_curso_kw: 48,
  }
}

const maquina = {
  id: 'maq-1',
  dispositivo_id: DISPOSITIVO_ID,
  nombre: 'Confeccionadora 1',
  umbral_marcha_w: 350,
  ventana_persistencia_lecturas: 2,
  ventana_persistencia_segundos: 60,
  esta_calibrada: true,
  ...creado,
}

const carga = {
  id: 'carga-1',
  dispositivo_id: DISPOSITIVO_ID,
  nombre: 'Compresor',
  categoria: 'FUERZA_MOTRIZ',
  naturaleza_electrica: 'MOTOR',
  patron_operacion: 'INDETERMINADO',
  potencia_nominal_w: 7500,
  potencia_esperada_w: 7300,
  esta_caracterizada: true,
  activa: true,
  ...creado,
}

const atribucion = {
  dispositivo_id: DISPOSITIVO_ID,
  desde: '2026-08-10T00:00:00Z',
  hasta: '2026-08-17T00:00:00Z',
  energia_total_kwh: 100,
  energia_atribuida_kwh: 60,
  residual_kwh: 40,
  residual_porcentaje: 40,
  items: [
    { carga_id: 'carga-1', nombre: 'Compresor', energia_kwh: 60, porcentaje: 60, intervalos: 12 },
    { carga_id: null, nombre: 'No atribuido', energia_kwh: 40, porcentaje: 40, intervalos: 0 },
  ],
  calidad_suficiente: true,
}

const facturas = ['2026-06', '2026-07'].map((periodo, i) => ({
  id: `fac-${i}`,
  plantaId: PLANTA_ID,
  periodo,
  proveedor: 'EDELAP',
  tipoDato: 'potencia',
  numeroFactura: `0001-0000${i}`,
  importeTotalArs: 1_250_000 + i * 80_000,
  potenciaContratadaPuntaKw: 60,
  potenciaContratadaFueraPuntaKw: 60,
  potenciaAdquiridaPuntaKw: 52,
  potenciaAdquiridaFueraPuntaKw: 58,
  energiaRegistradaTotalKwh: 18_400,
}))

const costoEstimado = {
  plantaId: PLANTA_ID,
  periodoActual: '2026-08',
  kwhConsumidoPeriodoActual: 9_800,
  valorEnergiaArsKwhPromedio: 98.5,
  costoEnergiaArs: 965_300,
  costoPotenciaArs: 412_000,
}

const alerta = {
  id: 1,
  dispositivo_id: DISPOSITIVO_ID,
  tipo_alerta: 'factor_potencia',
  severidad: 'alta',
  mensaje: 'Factor de potencia bajo',
  esta_resuelta: false,
  disparada_en: '2026-08-17T22:00:00-03:00',
  resuelta_en: null,
}

const diagnostico = {
  hallazgos: [
    {
      codigo: 'equipo_sin_senal',
      nivel: 'problema',
      texto: 'Sin señal: hace más de 15 minutos que no llegan datos.',
      dispositivo_id: DISPOSITIVO_ID,
      dispositivo_nombre: dispositivo.nombre,
      medido_en: '2026-08-17T22:15:00-03:00',
    },
  ],
  sugerencia: 'Revisá que el equipo tenga tensión y que el router esté encendido.',
  evaluado_en: '2026-08-17T23:00:00-03:00',
}

const casoResumen = {
  id: 'caso-1',
  planta_id: PLANTA_ID,
  planta_nombre: planta.nombre,
  dispositivo_id: DISPOSITIVO_ID,
  dispositivo_nombre: dispositivo.nombre,
  motivo: 'sin_datos',
  estado: 'abierto',
  creado_por_mi: true,
  ...creado,
}
export const caso = {
  ...casoResumen,
  descripcion: 'Desde anoche no veo el consumo del tablero.',
  diagnostico,
  creado_por: null as string | null,
}

function responder(ruta: string, escenario: Escenario): unknown {
  const vacio = escenario === 'vacio'
  const fin = Date.now() - (escenario === 'obsoleto' ? 180 * MINUTO : MINUTO)
  const lista = (items: unknown[]) => (vacio ? [] : items)
  if (/\/plantas$/.test(ruta)) return [planta]
  if (/\/asistencia\/diagnosticos$/.test(ruta)) return diagnostico
  if (/\/asistencia\/casos$/.test(ruta)) return lista([casoResumen])
  if (/\/asistencia\/casos\/[^/]+$/.test(ruta)) return caso
  if (/\/areas$/.test(ruta)) return { planta_id: PLANTA_ID, superficie_total_m2: null, areas: [] }
  if (/\/unifilar$/.test(ruta))
    return { planta_id: PLANTA_ID, nombre_planta: planta.nombre, nodos: lista(nodos) }
  if (/\/resumen\/historico$/.test(ruta))
    return lista(
      serie(fin).map((l) => ({
        momento: l.registrado_en,
        potencia_activa_total_w: l.potencia_activa_total_W,
        potencia_reactiva_total_var: l.potencia_reactiva_total_VAR,
        potencia_aparente_total_va: l.potencia_aparente_total_VA,
        factor_desplazamiento_total: l.factor_potencia_total,
        dispositivos_sin_dato: [],
      })),
    )
  if (/\/unifilar\/nodos\/[^/]+\/resumen$/.test(ruta)) return resumenNodo(fin)
  if (/\/dispositivos$/.test(ruta)) return lista([dispositivo])
  if (/\/telemetria\/latest\//.test(ruta))
    return { device_id: DISPOSITIVO_ID, instantanea: vacio ? null : lectura(fin), energia: null }
  if (/\/telemetria\/instantaneous\//.test(ruta)) return lista(serie(fin))
  if (/\/telemetria\/energy\//.test(ruta)) return lista(energias(fin))
  if (/\/fases-diagnostico\//.test(ruta))
    return { dispositivo_id: DISPOSITIVO_ID, secuencia_fases: 'DIRECTA', fases: {} }
  if (/\/alertas$/.test(ruta)) return lista([alerta])
  if (/\/disponibilidad\/maquinas$/.test(ruta)) return lista([maquina])
  if (/\/produccion\/maquinas\//.test(ruta)) return { maquina_id: 'maq-1', estado: 'SIN_EQUIPO' }
  if (/\/cargas\/atribucion$/.test(ruta))
    return vacio ? { ...atribucion, energia_total_kwh: null, items: [] } : atribucion
  if (/\/cargas$/.test(ruta)) return lista([carga])
  if (/\/facturas-distribuidora$/.test(ruta)) return lista(facturas)
  if (/\/costo-estimado$/.test(ruta))
    return vacio ? { plantaId: PLANTA_ID, periodoActual: '2026-08' } : costoEstimado
  return []
}

function json(route: Route, status: number, cuerpo: unknown): Promise<void> {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(cuerpo) })
}

/** Simula toda la API. En `error` fallan los datos, pero la sesión y las plantas responden. */
export async function simularApi(
  page: Page,
  escenario: Escenario = 'normal',
  opciones: {
    autenticado?: boolean
    enlaceVivo?: boolean
    rol?: 'superadmin' | 'admin' | 'operador'
  } = {},
): Promise<void> {
  const { autenticado = true, enlaceVivo = true, rol = 'operador' } = opciones
  await page.routeWebSocket('**/ws/live', (ws) => {
    if (!enlaceVivo) void ws.close({ code: 1008, reason: 'origin_no_permitido' })
  })
  await page.route('**/api/v1/**', async (route) => {
    const ruta = new URL(route.request().url()).pathname
    if (/\/auth\/me$/.test(ruta)) {
      if (!autenticado) return json(route, 401, { detail: 'credenciales_invalidas' })
      return json(route, 200, { usuario: rol, rol, totp_enabled: false })
    }
    // Sin respuesta: la pantalla queda en su estado de carga.
    if (escenario === 'carga' && !/\/plantas$/.test(ruta)) return
    if (escenario === 'error' && !/\/plantas$/.test(ruta))
      return json(route, 500, { detail: 'error_interno' })
    if (route.request().method() === 'POST' && /\/asistencia\/casos$/.test(ruta))
      return json(route, 201, caso)
    return json(route, 200, responder(ruta, escenario))
  })
}
