export type TipoNodoUnifilar =
  'acometida' | 'transformador' | 'tgbt' | 'interruptor' | 'seccional' | 'capacitor' | 'carga'

export type EstadoInterruptor = 'cerrado' | 'abierto' | 'trip' | 'desconocido'

export type ModoVisualizacionUnifilar = 'potencia' | 'calidad' | 'esquematico' | 'layout'

export interface TrafoInfo {
  tag: string
  potencia_kVA: number
  tension_primaria_V: number
  tension_secundaria_V: number
  grupo_conexion: string
  ucc_porcentaje: number
  regimen_neutro: string
}

export interface InterruptorCabeceraInfo {
  tag: string
  tipo: string
  in_A: number
  icu_kA: number
  estado: EstadoInterruptor
}

export interface BarraTGBTInfo {
  tag: string
  tension_nominal_V: number
  corriente_barra_A: number
  icw_kA: number
  frecuencia_hz: number
  fases: string
}

export interface BancoCapacitoresInfo {
  tag: string
  potencia_kvar: number
  reactancia_desintonia_hz: number
  in_A: number
  estado_interruptor: EstadoInterruptor
}

export interface AlimentadorUnifilar {
  id: string
  tag: string
  nombre: string
  tipo: TipoNodoUnifilar
  device_uid: string | null
  estado_interruptor: EstadoInterruptor
  calibre_in_A: number
  poder_corte_icu_kA: number
  ratio_tc: string | null
  cable: string
  longitud_estimada_m: number
  destino: string
  orden: number
}

export interface TopologiaUnifilar {
  planta_id: string
  nombre_planta: string
  tension_mt_V: number
  frecuencia_hz: number
  trafo: TrafoInfo
  tgbt: BarraTGBTInfo
  interruptor_general: InterruptorCabeceraInfo
  banco_capacitores: BancoCapacitoresInfo
  alimentadores: AlimentadorUnifilar[]
}
