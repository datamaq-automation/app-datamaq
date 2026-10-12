import type { Alerta } from '@/core/types/alerta'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { Maquina } from '@/core/types/maquina'
import type { Plan } from '@/core/types/plan'
import type { Planta } from '@/core/types/planta'
import type {
  AcumuladoEnergia,
  AnaliticaCalidadEnergia,
  EnergiaAgregada,
  LecturaInstantanea,
  MedicionFase,
  TelemetriaLatest,
} from '@/core/types/telemetria'
import type { MensajeWS } from '@/core/types/websocket'

export const fechaIso = '2026-08-17T12:00:00Z'

export const analiticaValida: AnaliticaCalidadEnergia = {
  requiere_compensacion: true,
  potencia_reactiva_a_compensar_kvar: 40.48,
  banco_sugerido_kvar: 50.0,
  penalizacion_estimada_ars: 1098487.8,
  desbalance_tension_porcentaje: 0.45,
  desbalance_corriente_porcentaje: 1.48,
  estado_fp: 'PENALIZADO',
  estado_tension: 'NORMAL',
}
/**
 * Analítica del backend para una instalación con FP técnicamente crítico pero exenta del cargo
 * ENRE (p. ej. categoría T1-R residencial, D-11 resuelto en backend 2026-09-13): el motor evalúa
 * la categoría tarifaria y emite requiere_compensacion:false / penalizacion_estimada_ars:null,
 * aunque estado_fp siga marcando el valor medido como crítico.
 */
export const analiticaExenta: AnaliticaCalidadEnergia = {
  requiere_compensacion: false,
  potencia_reactiva_a_compensar_kvar: null,
  banco_sugerido_kvar: 12.5,
  penalizacion_estimada_ars: null,
  desbalance_tension_porcentaje: 0.3,
  desbalance_corriente_porcentaje: null,
  estado_fp: 'PENALIZADO',
  estado_tension: 'NORMAL',
}

/** Analítica del backend cuando se abstiene: carga por debajo de los umbrales de medición. */
export const analiticaSinDatos: AnaliticaCalidadEnergia = {
  requiere_compensacion: false,
  potencia_reactiva_a_compensar_kvar: null,
  banco_sugerido_kvar: null,
  penalizacion_estimada_ars: null,
  desbalance_tension_porcentaje: 0.28,
  desbalance_corriente_porcentaje: null,
  estado_fp: 'SIN_DATOS',
  estado_tension: 'SIN_DATOS',
}

export const planValido: Plan = {
  id: 'plan-1',
  nombre: 'Gratuito',
  descripcion: 'Telemetría pública en vivo',
  precio_mensual_ars: 0,
  visibilidad: 'PUBLICO',
  retencion_dias: 30,
  granularidad_minutos: 5,
  max_dispositivos: 1,
  canales_notificacion: ['email'],
  creado_en: fechaIso,
  actualizado_en: fechaIso,
}

export const dispositivoValido: Dispositivo = {
  id: 'dev-1',
  device_uid: 'aa:bb:cc:dd:ee:ff',
  nombre: 'Medidor Planta 1',
  modelo: 'SmartPlus',
  tipo_instalacion: 'CONSUMO',
  fases_con_ti: 'R,S,T',
  planta_id: null,
  numero_serie: 'SN-001',
  version_hw: null,
  version_fw: null,
  ubicacion_tag: null,
  esta_activo: true,
  estado: 'activo',
  visto_por_ultima_vez: null,
  creado_en: fechaIso,
  actualizado_en: fechaIso,
}

export const maquinaValida: Maquina = {
  id: 'maq-1',
  dispositivo_id: 'dev-1',
  nombre: 'Formadora de Bolsas 1',
  umbral_marcha_w: 350,
  ventana_persistencia_lecturas: 2,
  ventana_persistencia_segundos: 60,
  esta_calibrada: true,
  creado_en: fechaIso,
  actualizado_en: fechaIso,
}

export const plantaValida: Planta = {
  id: 'planta-1',
  organizacion_id: 'org-1',
  nombre: 'Planta Córdoba',
  slug: 'planta-cordoba',
  direccion: 'Av. Siempre Viva 742',
  latitud: -31.4201,
  longitud: -64.1888,
  creado_en: fechaIso,
  actualizado_en: fechaIso,
}

export const faseR: MedicionFase = {
  voltage_V: 223.4,
  current_A: 1.2,
  net_active_power_W: 250.0,
  net_reactive_power_VAR: 30.0,
  net_apparent_power_VA: 252.0,
  power_factor: 0.99,
}

export const faseS: MedicionFase = {
  voltage_V: 222.1,
  current_A: 1.1,
  net_active_power_W: 245.0,
  net_reactive_power_VAR: 28.0,
  net_apparent_power_VA: 246.0,
  power_factor: 0.99,
}

export const faseT: MedicionFase = {
  voltage_V: 223.9,
  current_A: 1.3,
  net_active_power_W: 260.0,
  net_reactive_power_VAR: 32.0,
  net_apparent_power_VA: 262.0,
  power_factor: 0.99,
}

export const lecturaInstantanea: LecturaInstantanea = {
  id: 1,
  dispositivo_id: 'aa:bb:cc:dd:ee:ff',
  registrado_en: fechaIso,
  fase_r: faseR,
  fase_s: faseS,
  fase_t: faseT,
  potencia_activa_total_W: 755.0,
  potencia_reactiva_total_VAR: 90.0,
  potencia_aparente_total_VA: 760.0,
  factor_potencia_total: 0.99,
  corriente_neutro_estimada_A: 45.2,
}

export const acumuladoEnergia: AcumuladoEnergia = {
  id: 1,
  dispositivo_id: 'aa:bb:cc:dd:ee:ff',
  registrado_en: fechaIso,
  net_active_energy_kwh: 80.0,
  net_reactive_energy_kvarh: 10.0,
  imported_active_energy_kwh: 100.0,
  exported_active_energy_kwh: 20.0,
  imported_reactive_energy_kvarh: 15.0,
  exported_reactive_energy_kvarh: 5.0,
}

export const energiaAgregadaPrimerPeriodo: EnergiaAgregada = {
  periodo: '2026-09-01',
  energia_activa_neta_kwh: null,
  periodos_sin_datos_previos: 0,
}

export const energiaAgregadaValida: EnergiaAgregada = {
  periodo: '2026-09-02',
  energia_activa_neta_kwh: 5.0,
  periodos_sin_datos_previos: 0,
}

export const energiaAgregadaValida2: EnergiaAgregada = {
  periodo: '2026-09-03',
  energia_activa_neta_kwh: 7.0,
  periodos_sin_datos_previos: 0,
}

export const telemetriaLatest: TelemetriaLatest = {
  device_id: 'aa:bb:cc:dd:ee:ff',
  instantanea: lecturaInstantanea,
  energia: acumuladoEnergia,
}

export const alertaValida: Alerta = {
  id: 1,
  dispositivo_id: 'aa:bb:cc:dd:ee:ff',
  tipo_alerta: 'factor_potencia',
  severidad: 'alta',
  mensaje: 'Factor de potencia bajo',
  esta_resuelta: false,
  disparada_en: fechaIso,
  resuelta_en: null,
}

export const mensajeWS: MensajeWS = {
  topic: 'datamaq/planta/aa:bb:cc:dd:ee:ff/inst',
  data: {
    f: [
      { n: 'R', v: 223.4, i: 1.2, p: 250.0, q: 30.0, s: 252.0, pf: 0.99 },
      { n: 'S', v: 222.1, i: 1.1, p: 245.0, q: 28.0, s: 246.0, pf: 0.99 },
      { n: 'T', v: 223.9, i: 1.3, p: 260.0, q: 32.0, s: 262.0, pf: 0.99 },
    ],
    total: {
      net_active_power_W: 755.0,
      net_reactive_power_VAR: 90.0,
      net_apparent_power_VA: 760.0,
      power_factor: 0.99,
    },
    timestamp: fechaIso,
  },
  received_at: fechaIso,
}
